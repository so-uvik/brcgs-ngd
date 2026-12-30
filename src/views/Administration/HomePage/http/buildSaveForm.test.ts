// Run with: node --test src/views/Administration/HomePage/http/buildSaveForm.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSaveForm } from "./buildSaveForm.ts";

const image = (extra: object) => ({ type: "image", version: 1, alt: "", width: 10, height: 10, ...extra });
const doc = (...children: object[]): any => ({
  root: { type: "root", version: 1, children: [{ type: "paragraph", version: 1, children }] },
});

test("a new image becomes a file part and loses its src", () => {
  const file = new File(["x"], "a.png", { type: "image/png" });
  const form = buildSaveForm(doc(image({ src: "blob:a" })), "Hi", new Map([["blob:a", file]]), "1");
  const node = JSON.parse(form.get("content") as string).root.children[0].children[0];
  assert.match(node.upload, /^image-/);
  assert.equal(node.src, undefined);
  assert.equal((form.get(node.upload) as File).name, "a.png");
  assert.deepEqual([form.get("notice"), form.get("id")], ["Hi", "1"]);
});

test("a saved image keeps its assetId and sends no file", () => {
  const form = buildSaveForm(doc(image({ src: "https://signed", assetId: "abc" })), "", new Map(), "1");
  const node = JSON.parse(form.get("content") as string).root.children[0].children[0];
  assert.deepEqual([node.assetId, node.src, node.upload], ["abc", undefined, undefined]);
  assert.deepEqual([...form.keys()], ["content", "notice", "id"]);
});

test("the same new image pasted twice is sent once", () => {
  const file = new File(["x"], "a.png", { type: "image/png" });
  const form = buildSaveForm(doc(image({ src: "blob:a" }), image({ src: "blob:a" })), "", new Map([["blob:a", file]]), "1");
  const [first, second] = JSON.parse(form.get("content") as string).root.children[0].children;
  assert.equal(first.upload, second.upload);
  assert.equal([...form.keys()].filter((name) => name.startsWith("image-")).length, 1);
});

test("the editor's content is not changed", () => {
  const content = doc(image({ src: "blob:a" }));
  buildSaveForm(content, "", new Map([["blob:a", new File(["x"], "a.png")]]), "1");
  assert.equal(content.root.children[0].children[0].src, "blob:a");
});

test("a new image without its file fails instead of saving a broken page", () => {
  assert.throws(() => buildSaveForm(doc(image({ src: "blob:gone" })), "", new Map(), "1"));
});
