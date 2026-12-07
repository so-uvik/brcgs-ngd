import { useEffect, useRef, useState } from "react";
import {
  $createTextNode,
  $getSelection,
  $insertNodes,
  $isNodeSelection,
  $isRangeSelection,
  CAN_REDO_COMMAND,
  CAN_UNDO_COMMAND,
  COMMAND_PRIORITY_LOW,
  FORMAT_TEXT_COMMAND,
  REDO_COMMAND,
  UNDO_COMMAND,
  type NodeKey,
  type TextFormatType,
} from "lexical";
import { $createLinkNode, $isLinkNode, $toggleLink, formatUrl } from "@lexical/link";
import { INSERT_ORDERED_LIST_COMMAND, INSERT_UNORDERED_LIST_COMMAND, ListNode, REMOVE_LIST_COMMAND } from "@lexical/list";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $findMatchingParent, $getNearestNodeOfType, mergeRegister } from "@lexical/utils";
import {
  ArrowClockwiseIcon,
  ArrowCounterClockwiseIcon,
  ImageIcon,
  LinkIcon,
  ListBulletsIcon,
  ListNumbersIcon,
  TextBIcon,
  TextItalicIcon,
  TextUnderlineIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Toggle } from "@/components/ui/toggle";
import { $isImageNode } from "./ImageNode";
import { ADD_IMAGES_COMMAND, EDIT_IMAGE_ALT_COMMAND, IMAGE_TYPES } from "./ImagePlugin";

type ToolbarState = {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  list: "bullet" | "number" | null;
  /** The URL of the link the cursor is in. */
  link: string | null;
  /** The image that's selected on its own. */
  image: NodeKey | null;
};

const EMPTY: ToolbarState = { bold: false, italic: false, underline: false, list: null, link: null, image: null };

export default function ToolbarPlugin() {
  const [editor] = useLexicalComposerContext();
  const [state, setState] = useState<ToolbarState>(EMPTY);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  /** The link bar's URL; null hides the bar. */
  const [linkDraft, setLinkDraft] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(
    () =>
      mergeRegister(
        editor.registerUpdateListener(({ editorState }) =>
          editorState.read(() => {
            const selection = $getSelection();
            if ($isNodeSelection(selection)) {
              const [node, ...others] = selection.getNodes();
              return setState({ ...EMPTY, image: $isImageNode(node) && others.length === 0 ? node.getKey() : null });
            }
            if (!$isRangeSelection(selection)) return setState(EMPTY);
            const anchor = selection.anchor.getNode();
            const listType = $getNearestNodeOfType(anchor, ListNode)?.getListType();
            setState({
              bold: selection.hasFormat("bold"),
              italic: selection.hasFormat("italic"),
              underline: selection.hasFormat("underline"),
              list: listType === "bullet" || listType === "number" ? listType : null,
              link: $findMatchingParent(anchor, $isLinkNode)?.getURL() ?? null,
              image: null,
            });
          }),
        ),
        editor.registerCommand(CAN_UNDO_COMMAND, (can) => (setCanUndo(can), false), COMMAND_PRIORITY_LOW),
        editor.registerCommand(CAN_REDO_COMMAND, (can) => (setCanRedo(can), false), COMMAND_PRIORITY_LOW),
      ),
    [editor],
  );

  // The link bar shows while the cursor is in a link.
  useEffect(() => setLinkDraft(state.link), [state.link]);

  const format = (type: TextFormatType) => editor.dispatchCommand(FORMAT_TEXT_COMMAND, type);

  const toggleList = (type: "bullet" | "number") => {
    if (state.list === type) editor.dispatchCommand(REMOVE_LIST_COMMAND, undefined);
    else editor.dispatchCommand(type === "bullet" ? INSERT_UNORDERED_LIST_COMMAND : INSERT_ORDERED_LIST_COMMAND, undefined);
  };

  const saveLink = () => {
    const url = formatUrl(linkDraft?.trim() ?? "");
    if (!url) return;
    // CleanupPlugin decides whether the link opens in a new tab.
    editor.update(() => {
      const selection = $getSelection();
      if ($isRangeSelection(selection) && selection.isCollapsed() && !state.link) {
        // No text selected: the URL itself becomes the link text.
        $insertNodes([$createLinkNode(url).append($createTextNode(url))]);
      } else {
        $toggleLink(url);
      }
    });
    editor.focus();
  };

  const removeLink = () => {
    editor.update(() => $toggleLink(null));
    setLinkDraft(null);
    editor.focus();
  };

  return (
    <div className="border-b">
      <div role="toolbar" aria-label="Formatting" className="flex flex-wrap items-center gap-1 p-1">
        <Button variant="ghost" size="icon" aria-label="Undo" title="Undo" disabled={!canUndo} onClick={() => editor.dispatchCommand(UNDO_COMMAND, undefined)}>
          <ArrowCounterClockwiseIcon />
        </Button>
        <Button variant="ghost" size="icon" aria-label="Redo" title="Redo" disabled={!canRedo} onClick={() => editor.dispatchCommand(REDO_COMMAND, undefined)}>
          <ArrowClockwiseIcon />
        </Button>
        <span aria-hidden className="mx-1 h-5 w-px bg-border" />
        <Toggle aria-label="Bold" title="Bold" pressed={state.bold} onPressedChange={() => format("bold")}>
          <TextBIcon />
        </Toggle>
        <Toggle aria-label="Italic" title="Italic" pressed={state.italic} onPressedChange={() => format("italic")}>
          <TextItalicIcon />
        </Toggle>
        <Toggle aria-label="Underline" title="Underline" pressed={state.underline} onPressedChange={() => format("underline")}>
          <TextUnderlineIcon />
        </Toggle>
        <span aria-hidden className="mx-1 h-5 w-px bg-border" />
        <Toggle aria-label="Bulleted list" title="Bulleted list" pressed={state.list === "bullet"} onPressedChange={() => toggleList("bullet")}>
          <ListBulletsIcon />
        </Toggle>
        <Toggle aria-label="Numbered list" title="Numbered list" pressed={state.list === "number"} onPressedChange={() => toggleList("number")}>
          <ListNumbersIcon />
        </Toggle>
        <span aria-hidden className="mx-1 h-5 w-px bg-border" />
        <Toggle aria-label="Link" title="Link" pressed={linkDraft !== null} onPressedChange={(pressed) => setLinkDraft(pressed ? (state.link ?? "") : null)}>
          <LinkIcon />
        </Toggle>
        <Button variant="ghost" size="icon" aria-label="Insert image" title="Insert image" onClick={() => fileInput.current?.click()}>
          <ImageIcon />
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept={IMAGE_TYPES.join(",")}
          multiple
          hidden
          onChange={(event) => {
            const files = [...(event.target.files ?? [])];
            event.target.value = "";
            if (files.length) editor.dispatchCommand(ADD_IMAGES_COMMAND, files);
          }}
        />
        {state.image && (
          <Button variant="outline" size="sm" onClick={() => editor.dispatchCommand(EDIT_IMAGE_ALT_COMMAND, state.image!)}>
            Alt text
          </Button>
        )}
      </div>
      {linkDraft !== null && (
        <form
          aria-label="Link"
          className="flex flex-wrap items-center gap-2 border-t p-2"
          onSubmit={(event) => {
            event.preventDefault();
            saveLink();
          }}
        >
          <Input
            aria-label="Link address"
            placeholder="https://example.com"
            className="h-8 max-w-md flex-1"
            value={linkDraft}
            onChange={(event) => setLinkDraft(event.target.value)}
            autoFocus={!state.link}
          />
          <Button type="submit" size="sm" disabled={!linkDraft.trim()}>
            {state.link ? "Update" : "Add link"}
          </Button>
          {state.link && (
            <Button type="button" size="sm" variant="outline" onClick={removeLink}>
              Remove link
            </Button>
          )}
          <Button type="button" size="sm" variant="ghost" onClick={() => setLinkDraft(null)}>
            Close
          </Button>
        </form>
      )}
    </div>
  );
}
