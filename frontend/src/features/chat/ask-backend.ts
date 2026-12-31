import "server-only";

import { z } from "zod";
import { QUESTION_MAX_LENGTH, type ChatTurn } from "./contract";

const DEFAULT_BACKEND = "http://127.0.0.1:8013";
const BACKEND_TIMEOUT_MS = 50_000;

export const questionSchema = z.strictObject({
  question: z.string().trim().min(1).max(QUESTION_MAX_LENGTH),
  history: z.array(z.strictObject({
    question: z.string().trim().min(1).max(QUESTION_MAX_LENGTH),
    answer: z.string().trim().min(1).max(3000),
  })).max(10).default([]),
});

type BackendResult =
  | { ok: true; body: ReadableStream<Uint8Array> }
  | { ok: false; status: 422 | 429 | 502 | 503 | 504 };

export async function askBackend(
  question: string,
  history: ChatTurn[],
  requestSignal: AbortSignal,
): Promise<BackendResult> {
  const deadline = AbortSignal.timeout(BACKEND_TIMEOUT_MS);
  try {
    const base = process.env.CHATBOT_API_URL || DEFAULT_BACKEND;
    const response = await fetch(new URL("/api/ask/stream", base), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, history }),
      cache: "no-store",
      signal: AbortSignal.any([requestSignal, deadline]),
      redirect: "error",
    });
    if (!response.ok) {
      switch (response.status) {
        case 422:
        case 429:
        case 503:
        case 504:
          return { ok: false, status: response.status };
        default:
          return { ok: false, status: 502 };
      }
    }

    return response.body ? { ok: true, body: response.body } : { ok: false, status: 502 };
  } catch {
    return { ok: false, status: deadline.aborted ? 504 : 502 };
  }
}
