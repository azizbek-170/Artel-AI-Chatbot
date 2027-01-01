import type { Answer } from "./contract.ts";

export const STORAGE_KEY = "artel-chat-v1";
const MAX_SAVED = 20;

export type SavedTurn = { id: number; question: string; reply: { kind: "answer"; answer: Answer } };

/** Faqat javob kelgan savollar saqlanadi. */
export function serializeTurns(turns: readonly { id: number; question: string; reply: { kind: string } }[]) {
  return JSON.stringify(turns.filter((turn) => turn.reply.kind === "answer").slice(-MAX_SAVED));
}

/** Buzilgan yoki eski formatdagi yozuvlar tashlab yuboriladi. */
export function parseTurns(raw: string | null): SavedTurn[] {
  try {
    const data: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(data)) return [];
    return data.filter(
      (turn): turn is SavedTurn =>
        Number.isInteger(turn?.id) &&
        typeof turn.question === "string" &&
        turn.reply?.kind === "answer" &&
        typeof turn.reply.answer?.answer === "string" &&
        Array.isArray(turn.reply.answer.sources),
    );
  } catch {
    return [];
  }
}
