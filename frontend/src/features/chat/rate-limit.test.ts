import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createRateLimiter } from "./rate-limit.ts";

describe("rate limit", () => {
  it("limitdan oshsa rad etadi, bir daqiqadan keyin qayta ruxsat beradi", () => {
    let time = 0;
    const retryAfter = createRateLimiter(2, () => time);
    assert.equal(retryAfter("a"), 0);
    assert.equal(retryAfter("a"), 0);
    assert.equal(retryAfter("a"), 60);
    assert.equal(retryAfter("b"), 0);
    time = 60_000;
    assert.equal(retryAfter("a"), 0);
  });
});
