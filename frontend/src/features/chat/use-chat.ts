"use client";

import { useEffect, useRef, useState } from "react";
import type { Answer } from "./contract";
import { readAnswerStream } from "./read-stream";
import { parseTurns, serializeTurns, STORAGE_KEY } from "./storage";

export type Reply =
  | { kind: "pending"; text?: string }
  | { kind: "answer"; answer: Answer }
  | { kind: "error"; message: string };

export type Turn = {
  id: number;
  question: string;
  reply: Reply;
};

export type SendOptions = {
  /** Xato bergan savolni qayta yuborish uchun uning id’si. */
  retryId?: number;
  /** Ishlab turgan so‘rovni bekor qilib, o‘rniga yangisini yuboradi (ovozli rejim). */
  supersede?: boolean;
};

const ERROR_MESSAGES: Partial<Record<number, string>> = {
  422: "Savol 1–500 belgidan iborat bo‘lishi kerak.",
  429: "So‘rovlar ko‘p. Birozdan so‘ng qayta urinib ko‘ring.",
  503: "FAQ manbasi vaqtincha ishlamayapti. Keyinroq qayta urinib ko‘ring.",
  504: "Javob vaqtida kelmadi. Qayta urinib ko‘ring.",
};

const UNAVAILABLE = "Hozir javob olib bo‘lmadi. Qayta urinib ko‘ring.";

export function useChat() {
  const [turns, setTurns] = useState<Turn[]>([]);
  // Haqiqat manbai ref’da: ovozli rejimdagi eski closure’lar ham eng so‘nggi tarixni ko‘radi.
  const turnsRef = useRef<Turn[]>([]);
  const currentRequest = useRef<AbortController | null>(null);
  const nextId = useRef(0);

  useEffect(() => () => currentRequest.current?.abort(), []);

  // Saqlangan suhbat hydration’dan keyin o‘qiladi, aks holda server va brauzer HTML’i farq qiladi.
  useEffect(() => {
    let saved: Turn[] = [];
    try {
      saved = parseTurns(localStorage.getItem(STORAGE_KEY));
    } catch {
      return; // Brauzer xotirani taqiqlagan bo‘lsa, suhbat saqlanmaydi.
    }
    if (!saved.length || turnsRef.current.length) return;
    nextId.current = Math.max(...saved.map((turn) => turn.id));
    turnsRef.current = saved;
    setTurns(saved);
  }, []);

  function commit(update: (items: Turn[]) => Turn[]) {
    turnsRef.current = update(turnsRef.current);
    setTurns(turnsRef.current);
    try {
      localStorage.setItem(STORAGE_KEY, serializeTurns(turnsRef.current));
    } catch {
      // Xotira to‘lgan yoki taqiqlangan: chat baribir ishlayveradi.
    }
  }

  /** Javobni qaytaradi. So‘rov bekor qilingan yoki almashtirilgan bo‘lsa `null`. */
  async function send(question: string, options: SendOptions = {}): Promise<Reply | null> {
    const { retryId, supersede = false } = options;
    if (currentRequest.current) {
      if (!supersede) return null;
      currentRequest.current.abort();
      currentRequest.current = null;
      // Javobi kelmagan eski savol ro‘yxatdan olib tashlanadi, shunda history ham, chat ham toza qoladi.
      commit((items) => items.filter((turn) => turn.reply.kind !== "pending" || turn.id === retryId));
    }

    const id = retryId ?? ++nextId.current;
    const request = new AbortController();
    currentRequest.current = request;
    const history = turnsRef.current
      .filter((turn) => (retryId === undefined || turn.id < retryId) && turn.reply.kind === "answer")
      .slice(-10)
      .flatMap((turn) =>
        turn.reply.kind === "answer"
          ? [{ question: turn.question, answer: turn.reply.answer.answer }]
          : [],
      );
    const pending: Turn = { id, question, reply: { kind: "pending" } };
    commit((items) =>
      retryId === undefined
        ? [...items, pending]
        : items.map((turn) => (turn.id === id ? pending : turn)),
    );

    let reply: Reply;
    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, history }),
        signal: request.signal,
      });
      const result =
        response.ok && response.body
          ? await readAnswerStream(response.body, (text) => {
              if (currentRequest.current !== request) return;
              // Oraliq matn xotiraga yozilmaydi, faqat ekranga chiqadi.
              turnsRef.current = turnsRef.current.map((turn) =>
                turn.id === id ? { ...turn, reply: { kind: "pending", text } } : turn,
              );
              setTurns(turnsRef.current);
            })
          : { ok: false as const, status: response.status };
      reply = result.ok
        ? { kind: "answer", answer: result.answer }
        : { kind: "error", message: ERROR_MESSAGES[result.status] ?? UNAVAILABLE };
    } catch {
      reply = { kind: "error", message: UNAVAILABLE };
    }

    if (currentRequest.current !== request || request.signal.aborted) return null;
    currentRequest.current = null;
    commit((items) => items.map((turn) => (turn.id === id ? { ...turn, reply } : turn)));
    return reply;
  }

  function reset() {
    currentRequest.current?.abort();
    currentRequest.current = null;
    commit(() => []);
  }

  return {
    turns,
    isPending: turns.some((turn) => turn.reply.kind === "pending"),
    send,
    reset,
  };
}
