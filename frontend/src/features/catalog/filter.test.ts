import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { filterProducts } from "./filter.ts";
import { products } from "./products.ts";

const none = { brand: null, category: null, query: "" };

describe("catalog filter", () => {
  it("filtrsiz hammasini qaytaradi", () => {
    assert.equal(filterProducts(products, none).length, products.length);
  });

  it("brend, toifa va chiziqchasiz model bo‘yicha toraytiradi", () => {
    const found = filterProducts(products, { brand: "artel", category: "builtin", query: "l0960" });
    assert.deepEqual(found.map((product) => product.id), ["l-0960-touch"]);
    assert.deepEqual(filterProducts(products, { ...none, query: "yo‘qmodel" }), []);
  });
});
