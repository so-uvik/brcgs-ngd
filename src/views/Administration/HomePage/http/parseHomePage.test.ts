// Run with: node --test src/views/Administration/HomePage/http/parseHomePage.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseHomePage } from "./parseHomePage.ts";

test("a page is read with or without the outer content, and its images get their signed address", () => {
  const image = { type: "image", assetId: "a", src: "https://blob/a.png", sasUrl: "https://blob/a.png?sig=1" };
  const root = { type: "root", children: [{ type: "columns", children: [{ type: "column", children: [image] }] }] };
  const saved = { homepageId: "1", content: JSON.stringify({ root }), notice: "Hi" };
  for (const data of [{ content: saved }, saved]) {
    const page: any = parseHomePage(data);
    assert.equal(page.notice, "Hi");
    assert.equal(page.content.root.children[0].children[0].children[0].src, "https://blob/a.png?sig=1");
  }
});

test("a page nobody has saved yet is empty", () => {
  assert.deepEqual(parseHomePage({ content: { homepageId: "1", content: "", notice: null } }), { content: null, notice: "" });
});
