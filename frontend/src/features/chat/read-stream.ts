import type { Answer } from "./contract.ts";

export type StreamResult = { ok: true; answer: Answer } | { ok: false; status: number };

type StreamEvent =
  | { type: "delta"; answer: string }
  | { type: "done"; answer: Answer }
  | { type: "error"; status: number };

/** Backend’ning NDJSON oqimini o‘qiydi. Oqim `done`siz uzilsa, xato hisoblanadi. */
export async function readAnswerStream(
  body: ReadableStream<Uint8Array>,
  onDelta: (answer: string) => void,
): Promise<StreamResult> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const event: StreamEvent = JSON.parse(line);
      if (event.type === "delta") onDelta(event.answer);
      else if (event.type === "error") return { ok: false, status: event.status };
      else if (typeof event.answer?.answer === "string" && Array.isArray(event.answer.sources)) {
        return { ok: true, answer: event.answer };
      } else return { ok: false, status: 502 };
    }
    if (done) return { ok: false, status: 502 };
  }
}
