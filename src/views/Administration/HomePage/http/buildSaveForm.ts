import type { SerializedEditorState, SerializedLexicalNode } from "lexical";

type ContentNode = SerializedLexicalNode & { children?: ContentNode[]; src?: string; assetId?: string; upload?: string };

/**
 * The save request body: the content JSON, the notice, and one file part per new image.
 * A saved image keeps its `assetId`; a new one gets `upload`, naming its file part. `src` is never sent,
 * because the backend adds a fresh one each time the page is loaded.
 * `images` maps each new image's local `src` (an object URL) to its file.
 */
export function buildSaveForm(content: SerializedEditorState, notice: string, images: Map<string, File>,id:string): FormData {
  const json = structuredClone(content);
  const parts = new Map<string, string>(); // src → part name, so an image pasted twice is sent once

  const visit = (node: ContentNode) => {
    if (node.type === "image") {
      if (!node.assetId) {
        const file = node.src ? images.get(node.src) : undefined;
        if (!file) throw new Error(`No file for the new image ${node.src}`);
        // if (!parts.has(node.src!)) parts.set(node.src!, `image-${parts.size + 1}`);
         const uniqueImageName = `image-${crypto.randomUUID()}`;
         if (!parts.has(node.src!)) parts.set(node.src!, uniqueImageName);
         
        node.upload = parts.get(node.src!);
      }
      delete node.src;
    }
    node.children?.forEach(visit);
  };
  visit(json.root as ContentNode);

  const form = new FormData();
  form.append("content", JSON.stringify(json));
  form.append("notice", notice);
  form.append("id", id);
  parts.forEach((name, src) => form.append(name, images.get(src)!));
  return form;
}
