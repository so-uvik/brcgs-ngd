import { useEffect, useRef, useState } from "react";
import {
  $createParagraphNode,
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
import { $createHeadingNode, $isHeadingNode } from "@lexical/rich-text";
import { $getSelectionStyleValueForProperty, $patchStyleText, $setBlocksType } from "@lexical/selection";
import { $findMatchingParent, $getNearestNodeOfType, mergeRegister } from "@lexical/utils";
import {
  ArrowClockwiseIcon,
  ArrowCounterClockwiseIcon,
  ImageIcon,
  LinkIcon,
  ListBulletsIcon,
  ListNumbersIcon,
  MinusIcon,
  PlusIcon,
  TextBIcon,
  TextItalicIcon,
  TextUnderlineIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Toggle } from "@/components/ui/toggle";
import { MAX_FONT_SIZE, MIN_FONT_SIZE } from "./fontSize";
import { $isImageNode } from "./ImageNode";
import { ADD_IMAGES_COMMAND, EDIT_IMAGE_ALT_COMMAND, IMAGE_TYPES } from "./ImagePlugin";

type Block = "paragraph" | "h1" | "h2" | "h3";

const BLOCKS: { value: Block; label: string }[] = [
  { value: "paragraph", label: "Normal" },
  { value: "h1", label: "Heading 1" },
  { value: "h2", label: "Heading 2" },
  { value: "h3", label: "Heading 3" },
];

type ToolbarState = {
  /** The block the cursor is in: a heading, or "paragraph" for anything else. */
  block: Block;
  /** The selected text's size in px, as the dial shows it; "" when no text is selected. */
  fontSize: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  list: "bullet" | "number" | null;
  /** The URL of the link the cursor is in. */
  link: string | null;
  /** The image that's selected on its own. */
  image: NodeKey | null;
};

const EMPTY: ToolbarState = {
  block: "paragraph",
  fontSize: "",
  bold: false,
  italic: false,
  underline: false,
  list: null,
  link: null,
  image: null,
};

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
            const top = anchor.getTopLevelElement();
            const tag = $isHeadingNode(top) ? top.getTag() : null;
            // The size set on the text; if none (or mixed), the size it shows at, such as a heading's.
            const element = editor.getElementByKey(anchor.getKey());
            const size =
              $getSelectionStyleValueForProperty(selection, "font-size", "") || (element ? getComputedStyle(element).fontSize : "");
            setState({
              block: tag === "h1" || tag === "h2" || tag === "h3" ? tag : "paragraph",
              fontSize: size ? String(Math.round(parseFloat(size))) : "",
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

  // What's typed in the dial, until Enter or leaving the box applies it.
  const [sizeDraft, setSizeDraft] = useState("");
  useEffect(() => setSizeDraft(state.fontSize), [state.fontSize]);

  const format = (type: TextFormatType) => editor.dispatchCommand(FORMAT_TEXT_COMMAND, type);

  const setBlock = (block: Block) =>
    editor.update(() =>
      $setBlocksType($getSelection(), () => (block === "paragraph" ? $createParagraphNode() : $createHeadingNode(block))),
    );

  const setFontSize = (size: number) => {
    if (Number.isNaN(size)) return setSizeDraft(state.fontSize);
    const px = Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, size));
    setSizeDraft(String(px));
    editor.update(() => {
      const selection = $getSelection();
      if (selection) $patchStyleText(selection, { "font-size": `${px}px` });
    });
  };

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
        <Select items={BLOCKS} value={state.block} onValueChange={(block) => block && setBlock(block)}>
          <SelectTrigger aria-label="Text style" title="Text style" className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {BLOCKS.map((block) => (
              <SelectItem key={block.value} value={block.value}>
                {block.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span aria-hidden className="mx-1 h-5 w-px bg-border" />
        <Button
          variant="ghost"
          size="icon"
          aria-label="Decrease font size"
          title="Decrease font size"
          disabled={!state.fontSize || Number(state.fontSize) <= MIN_FONT_SIZE}
          onClick={() => setFontSize(Number(state.fontSize) - 1)}
        >
          <MinusIcon />
        </Button>
        <Input
          aria-label="Font size"
          title={`Font size (${MIN_FONT_SIZE}–${MAX_FONT_SIZE})`}
          inputMode="numeric"
          className="h-8 w-12 px-1 text-center"
          value={sizeDraft}
          onChange={(event) => setSizeDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            setFontSize(parseInt(sizeDraft, 10));
          }}
          onBlur={() => sizeDraft !== state.fontSize && setFontSize(parseInt(sizeDraft, 10))}
        />
        <Button
          variant="ghost"
          size="icon"
          aria-label="Increase font size"
          title="Increase font size"
          disabled={!state.fontSize || Number(state.fontSize) >= MAX_FONT_SIZE}
          onClick={() => setFontSize(Number(state.fontSize) + 1)}
        >
          <PlusIcon />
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
