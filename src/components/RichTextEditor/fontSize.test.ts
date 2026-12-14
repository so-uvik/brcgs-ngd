import { test } from "node:test";
import assert from "node:assert/strict";
import { allowedTextStyle } from "./fontSize.ts";

test("keeps a font size the dial could set, in the dial's own format", () => {
  assert.equal(allowedTextStyle("font-size: 20px;"), "font-size: 20px;");
  assert.equal(allowedTextStyle("color: red; font-size:20px"), "font-size: 20px;");
});

test("drops every other style", () => {
  assert.equal(allowedTextStyle("color: red; font-family: Arial;"), "");
  assert.equal(allowedTextStyle(""), "");
});

test("drops sizes the dial can't set", () => {
  assert.equal(allowedTextStyle("font-size: 11pt;"), "");
  assert.equal(allowedTextStyle("font-size: 14.6667px;"), "");
  assert.equal(allowedTextStyle("font-size: 7px;"), "");
  assert.equal(allowedTextStyle("font-size: 73px;"), "");
  assert.equal(allowedTextStyle("line-font-size: 20px;"), "");
});
