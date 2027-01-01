import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readAnswerStream } from "./read-stream.ts";

function streamOf(text: string, size: number) {
  const bytes = new TextEncoder().encode(text);
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (let i = 0; i < bytes.length; i += size) controller.enqueue(bytes.slice(i, i + size));
      controller.close();
    },
  });
}

const answer = { status: "found", answer: "sig‘imi 243 litr", sources: [] };

describe("answer stream", () => {
  it("bo‘laklarga bo‘lingan qatorlar va harflarni yig‘adi", async () => {
    const text = `{"type":"delta","answer":"sig‘imi"}\n${JSON.stringify({ type: "done", answer })}\n`;
    const seen: string[] = [];
    const result = await readAnswerStream(streamOf(text, 3), (value) => seen.push(value));
    assert.deepEqual(seen, ["sig‘imi"]);
    assert.deepEqual(result, { ok: true, answer });
  });

  it("uzilgan oqim va xato hodisasi xato qaytaradi", async () => {
    const ignore = () => {};
    assert.deepEqual(await readAnswerStream(streamOf('{"type":"delta","answer":"a"}\n', 8), ignore), { ok: false, status: 502 });
    assert.deepEqual(await readAnswerStream(streamOf('{"type":"error","status":504}\n', 8), ignore), { ok: false, status: 504 });
  });
});
