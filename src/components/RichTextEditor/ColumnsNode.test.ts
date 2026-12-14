import { test } from "node:test";
import assert from "node:assert/strict";
import { columnWidth } from "./ColumnsNode.ts";

test("keeps a whole % from 15 to 85", () => {
  assert.equal(columnWidth(15), 15);
  assert.equal(columnWidth(70), 70);
  assert.equal(columnWidth(85), 85);
});

test("moves other numbers to the nearest width the dial could set", () => {
  assert.equal(columnWidth(5), 15);
  assert.equal(columnWidth(95), 85);
  assert.equal(columnWidth(33.4), 33);
  assert.equal(columnWidth("40"), 40);
});

test("uses 70 for anything that isn't a number", () => {
  assert.equal(columnWidth(undefined), 70);
  assert.equal(columnWidth("30%; background: red"), 70);
  assert.equal(columnWidth({}), 70);
});
