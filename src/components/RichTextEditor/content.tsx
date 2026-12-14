import { useEffect } from "react";
import {
  $createParagraphNode,
  $getRoot,
  $insertNodes,
  $isRootNode,
  $setSelection,
  HISTORY_MERGE_TAG,
  IS_BOLD,
  IS_ITALIC,
  IS_UNDERLINE,
  ParagraphNode,
  TextNode,
  type EditorThemeClasses,
} from "lexical";
import { $generateNodesFromDOM } from "@lexical/html";
import { LinkNode } from "@lexical/link";
import { ListItemNode, ListNode } from "@lexical/list";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { HeadingNode } from "@lexical/rich-text";
import { $unwrapNode, mergeRegister } from "@lexical/utils";
import { $isColumnNode, $isColumnsNode, $removeColumns, ColumnNode, ColumnsNode } from "./ColumnsNode";
import { allowedTextStyle } from "./fontSize";
import { ImageNode } from "./ImageNode";

/** Shared by the editor and the viewer, so users see exactly what the admin saw. */
export const contentNodes = [HeadingNode, ListNode, ListItemNode, LinkNode, ImageNode, ColumnsNode, ColumnNode];

export const contentTheme: EditorThemeClasses = {
  paragraph: "mb-3",
  heading: {
    h1: "mb-3 text-3xl font-bold",
    h2: "mb-3 text-2xl font-bold",
    h3: "mb-3 text-xl font-semibold",
  },
  list: {
    ul: "mb-3 ml-6 list-disc",
    ol: "mb-3 ml-6 list-decimal",
    nested: { listitem: "list-none" },
  },
  link: "text-primary underline underline-offset-4",
  text: { bold: "font-bold", italic: "italic", underline: "underline" },
  columns: "mb-3 grid gap-6",
  // The shaded panel colour of the site's current home page.
  columnShaded: "bg-[#f7f7f2] p-4",
};

const ALLOWED_TEXT_FORMATS = IS_BOLD | IS_ITALIC | IS_UNDERLINE;

function isExternal(url: string) {
  try {
    const parsed = new URL(url, window.location.href);
    return /^https?:$/.test(parsed.protocol) && parsed.origin !== window.location.origin;
  } catch {
    return false;
  }
}

/**
 * Keeps content within what the toolbar offers, however it got in (typed, pasted or old HTML):
 * removes other text formats, inline styles other than a font size (colours, fonts), and block
 * alignment; turns headings 4–6 into heading 3; makes links to other sites open in a new tab; and keeps
 * columns as two columns at the top level (pasted inside a column, or left with one, they become plain content).
 * Other unsupported blocks, such as quotes, already become paragraphs: their nodes aren't registered.
 */
export function CleanupPlugin() {
  const [editor] = useLexicalComposerContext();
  useEffect(
    () =>
      mergeRegister(
        editor.registerNodeTransform(TextNode, (node) => {
          if (node.getFormat() & ~ALLOWED_TEXT_FORMATS) node.setFormat(node.getFormat() & ALLOWED_TEXT_FORMATS);
          const style = allowedTextStyle(node.getStyle());
          if (node.getStyle() !== style) node.setStyle(style);
        }),
        editor.registerNodeTransform(ParagraphNode, (node) => {
          if (node.getFormatType()) node.setFormat("");
          if (node.getIndent()) node.setIndent(0);
        }),
        editor.registerNodeTransform(HeadingNode, (node) => {
          if (!["h1", "h2", "h3"].includes(node.getTag())) node.setTag("h3");
          if (node.getFormatType()) node.setFormat("");
          if (node.getIndent()) node.setIndent(0);
        }),
        editor.registerNodeTransform(LinkNode, (node) => {
          const external = isExternal(node.getURL());
          const [target, rel] = external ? ["_blank", "noopener noreferrer"] : [null, null];
          if (node.getTarget() !== target) node.setTarget(target);
          if (node.getRel() !== rel) node.setRel(rel);
        }),
        editor.registerNodeTransform(ColumnsNode, (node) => {
          const columns = node.getChildren();
          if (!$isRootNode(node.getParent()) || columns.length !== 2 || !columns.every($isColumnNode)) $removeColumns(node);
        }),
        editor.registerNodeTransform(ColumnNode, (node) => {
          if (!$isColumnsNode(node.getParent())) $unwrapNode(node);
          else if (node.isEmpty()) node.append($createParagraphNode());
        }),
      ),
    [editor],
  );
  return null;
}

/** Fills the editor from a page's old HTML. Must come after CleanupPlugin, so the cleanup applies. */
export function LegacyHtmlPlugin({ html }: { html: string }) {
  const [editor] = useLexicalComposerContext();
  useEffect(() => {
    editor.update(
      () => {
        const nodes = $generateNodesFromDOM(editor, new DOMParser().parseFromString(html, "text/html"));
        const root = $getRoot();
        root.clear().select();
        $insertNodes(nodes);
        $setSelection(null);
      },
      // Not undoable, and doesn't count as an unsaved change.
      { tag: HISTORY_MERGE_TAG },
    );
  }, [editor, html]);
  return null;
}
