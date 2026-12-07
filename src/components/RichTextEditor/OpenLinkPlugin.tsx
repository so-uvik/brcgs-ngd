import { useEffect } from "react";
import { $getNearestNodeFromDOMNode, CLICK_COMMAND, COMMAND_PRIORITY_LOW } from "lexical";
import { $isLinkNode } from "@lexical/link";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $findMatchingParent } from "@lexical/utils";

/**
 * Ctrl+click (Cmd+click on Mac) opens a link in a new tab while editing. A plain click only places
 * the cursor, so the admin can edit the link; browsers don't follow links inside editable content.
 */
export default function OpenLinkPlugin() {
  const [editor] = useLexicalComposerContext();
  useEffect(
    () =>
      editor.registerCommand(
        CLICK_COMMAND,
        (event) => {
          if (!(event.ctrlKey || event.metaKey) || !(event.target instanceof Node)) return false;
          const node = $getNearestNodeFromDOMNode(event.target);
          const link = node && $findMatchingParent(node, $isLinkNode);
          if (!link) return false;
          event.preventDefault();
          // sanitizeUrl turns javascript: and other unsafe URLs into about:blank.
          window.open(link.sanitizeUrl(link.getURL()), "_blank", "noopener,noreferrer");
          return true;
        },
        COMMAND_PRIORITY_LOW,
      ),
    [editor],
  );
  return null;
}
