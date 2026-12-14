import { useEffect } from "react";
import {
  $createParagraphNode,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  COMMAND_PRIORITY_LOW,
  KEY_ARROW_DOWN_COMMAND,
  KEY_ARROW_LEFT_COMMAND,
  KEY_ARROW_RIGHT_COMMAND,
  KEY_ARROW_UP_COMMAND,
  type ElementNode,
  type LexicalNode,
  type PointType,
} from "lexical";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $findMatchingParent, mergeRegister } from "@lexical/utils";
import { $isColumnsNode } from "./ColumnsNode";

/**
 * Columns can start or end the page, leaving no line above or below them for the cursor.
 * There, an arrow key at the columns' very start or end adds that line.
 */
export default function ColumnsPlugin() {
  const [editor] = useLexicalComposerContext();
  useEffect(() => {
    const leave = (before: boolean) => (event: KeyboardEvent) => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection) || !selection.isCollapsed()) return false;
      const columns = $findMatchingParent(selection.anchor.getNode(), $isColumnsNode);
      if (!columns || (before ? columns.getPreviousSibling() : columns.getNextSibling())) return false;
      if (!$isAtEdge(selection.anchor, columns, before)) return false;
      const line = $createParagraphNode();
      if (before) columns.insertBefore(line);
      else columns.insertAfter(line);
      line.select();
      event.preventDefault();
      return true;
    };
    return mergeRegister(
      editor.registerCommand(KEY_ARROW_UP_COMMAND, leave(true), COMMAND_PRIORITY_LOW),
      editor.registerCommand(KEY_ARROW_LEFT_COMMAND, leave(true), COMMAND_PRIORITY_LOW),
      editor.registerCommand(KEY_ARROW_DOWN_COMMAND, leave(false), COMMAND_PRIORITY_LOW),
      editor.registerCommand(KEY_ARROW_RIGHT_COMMAND, leave(false), COMMAND_PRIORITY_LOW),
    );
  }, [editor]);
  return null;
}

/** Whether the point is at the very start (or end) of the container's content. */
function $isAtEdge(point: PointType, container: ElementNode, start: boolean) {
  let node: LexicalNode = point.getNode();
  // A point is in a text node (offset in characters) or an element (offset in children).
  const end = $isElementNode(node) ? node.getChildrenSize() : node.getTextContentSize();
  if (point.offset !== (start ? 0 : end)) return false;
  for (; !node.is(container); node = node.getParentOrThrow()) {
    if (start ? node.getPreviousSibling() : node.getNextSibling()) return false;
  }
  return true;
}
