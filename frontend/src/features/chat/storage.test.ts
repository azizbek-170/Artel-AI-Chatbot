import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseTurns, serializeTurns } from "./storage.ts";

const turn = { id: 1, question: "q", reply: { kind: "answer", answer: { answer: "a", sources: [] } } };

describe("chat storage", () => {
  it("faqat javobli savollarni saqlab qayta o‘qiydi", () => {
    const raw = serializeTurns([turn, { id: 2, question: "x", reply: { kind: "pending" } }]);
    assert.deepEqual(parseTurns(raw), [turn]);
  });

  it("buzilgan yozuvni e’tiborsiz qoldiradi", () => {
    for (const raw of [null, "{", "{}", '[null,{"id":1}]']) assert.deepEqual(parseTurns(raw), []);
  });
});
