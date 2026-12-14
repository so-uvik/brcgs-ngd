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
import { $findMatchingParent, $getNearestNodeOfType, $insertNodeToNearestRoot, mergeRegister } from "@lexical/utils";
import {
  ArrowClockwiseIcon,
  ArrowCounterClockwiseIcon,
  ColumnsIcon,
  ImageIcon,
  LinkIcon,
  ListBulletsIcon,
  ListNumbersIcon,
  MinusIcon,
  PaintBucketIcon,
  PlusIcon,
  TextBIcon,
  TextItalicIcon,
  TextUnderlineIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Toggle } from "@/components/ui/toggle";
import {
  $createColumnNode,
  $createColumnsNode,
  $isColumnNode,
  $isColumnsNode,
  $removeColumns,
  columnWidth,
  MAX_COLUMN_WIDTH,
  MIN_COLUMN_WIDTH,
} from "./ColumnsNode";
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
  /** The column the cursor (or selected image) is in: its width in %, and whether it's shaded. */
  column: { width: number; shaded: boolean } | null;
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
  column: null,
};

function $selectedColumn() {
  const node = $getSelection()?.getNodes()[0];
  return node ? $findMatchingParent(node, $isColumnNode) : null;
}

function $columnState(): ToolbarState["column"] {
  const column = $selectedColumn();
  const columns = column?.getParent();
  if (!column || !$isColumnsNode(columns)) return null;
  // The node keeps the left column's width; the right column has the rest.
  const width = column.getIndexWithinParent() === 0 ? columns.getWidth() : 100 - columns.getWidth();
  return { width, shaded: column.isShaded() };
}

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
              return setState({
                ...EMPTY,
                image: $isImageNode(node) && others.length === 0 ? node.getKey() : null,
                column: $columnState(),
              });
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
              column: $columnState(),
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

  // The same for the column width dial.
  const columnWidthNow = state.column ? String(state.column.width) : "";
  const [widthDraft, setWidthDraft] = useState("");
  useEffect(() => setWidthDraft(columnWidthNow), [columnWidthNow]);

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

  // Pressed while the cursor is in columns, like the list buttons: pressing it then removes the columns, keeping their content.
  const toggleColumns = () => {
    editor.update(() => {
      const columns = $selectedColumn()?.getParent();
      if ($isColumnsNode(columns)) return $removeColumns(columns);
      const left = $createColumnNode().append($createParagraphNode());
      const right = $createColumnNode().append($createParagraphNode());
      $insertNodeToNearestRoot($createColumnsNode().append(left, right));
      left.selectStart();
    });
    editor.focus();
  };

  /** Sets the width of the column the cursor is in; the other column gets the rest. */
  const setColumnWidth = (width: number) => {
    if (Number.isNaN(width)) return setWidthDraft(columnWidthNow);
    const percent = columnWidth(width);
    setWidthDraft(String(percent));
    editor.update(() => {
      const column = $selectedColumn();
      const columns = column?.getParent();
      if (column && $isColumnsNode(columns)) columns.setWidth(column.getIndexWithinParent() === 0 ? percent : 100 - percent);
    });
  };

  const toggleShade = () =>
    editor.update(() => {
      const column = $selectedColumn();
      column?.setShaded(!column.isShaded());
    });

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
        <span aria-hidden className="mx-1 h-5 w-px bg-border" />
        <Toggle aria-label="Columns" title="Columns" pressed={state.column !== null} onPressedChange={toggleColumns}>
          <ColumnsIcon />
        </Toggle>
      </div>
      {state.column && (
        <div role="group" aria-label="Column" className="flex flex-wrap items-center gap-1 border-t p-1">
          <span className="px-2 text-sm text-muted-foreground">Column width</span>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Narrow this column"
            title="Narrow this column"
            disabled={state.column.width <= MIN_COLUMN_WIDTH}
            onClick={() => setColumnWidth(state.column!.width - 5)}
          >
            <MinusIcon />
          </Button>
          <Input
            aria-label="Column width (%)"
            title={`Column width (${MIN_COLUMN_WIDTH}–${MAX_COLUMN_WIDTH}%)`}
            inputMode="numeric"
            className="h-8 w-12 px-1 text-center"
            value={widthDraft}
            onChange={(event) => setWidthDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              setColumnWidth(parseInt(widthDraft, 10));
            }}
            onBlur={() => widthDraft !== columnWidthNow && setColumnWidth(parseInt(widthDraft, 10))}
          />
          <span aria-hidden className="text-sm">
            %
          </span>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Widen this column"
            title="Widen this column"
            disabled={state.column.width >= MAX_COLUMN_WIDTH}
            onClick={() => setColumnWidth(state.column!.width + 5)}
          >
            <PlusIcon />
          </Button>
          <span aria-hidden className="mx-1 h-5 w-px bg-border" />
          <Toggle aria-label="Shade this column" title="Shade this column" pressed={state.column.shaded} onPressedChange={toggleShade}>
            <PaintBucketIcon />
            Shade
          </Toggle>
        </div>
      )}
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
