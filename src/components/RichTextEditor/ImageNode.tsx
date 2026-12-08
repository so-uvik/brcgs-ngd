import { useEffect, useRef, type JSX } from "react";
import {
  $applyNodeReplacement,
  CLICK_COMMAND,
  COMMAND_PRIORITY_LOW,
  DecoratorNode,
  type NodeKey,
  type SerializedLexicalNode,
  type Spread,
} from "lexical";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { useLexicalEditable } from "@lexical/react/useLexicalEditable";
import { useLexicalNodeSelection } from "@lexical/react/useLexicalNodeSelection";

/**
 * A saved image has an `assetId`, and `src` is the URL the backend gave it when the page loaded.
 * A new image has no `assetId` yet, and `src` is a local object URL for its file.
 * `alt` is "" for a decorative image. New fields (size, caption…) can be added here later.
 */
export type SerializedImageNode = Spread<
  { src: string; alt: string; width: number; height: number; assetId?: string },
  SerializedLexicalNode
>;

export class ImageNode extends DecoratorNode<JSX.Element> {
  __src: string;
  __alt: string;
  __width: number;
  __height: number;
  __assetId?: string;

  static getType() {
    return "image";
  }

  static clone(node: ImageNode) {
    return new ImageNode(node.__src, node.__alt, node.__width, node.__height, node.__assetId, node.__key);
  }

  static importJSON(json: SerializedImageNode) {
    return $createImageNode(json);
  }

  constructor(src: string, alt: string, width: number, height: number, assetId?: string, key?: NodeKey) {
    super(key);
    this.__src = src;
    this.__alt = alt;
    this.__width = width;
    this.__height = height;
    this.__assetId = assetId;
  }

  exportJSON(): SerializedImageNode {
    return {
      type: "image",
      version: 1,
      src: this.__src,
      alt: this.__alt,
      width: this.__width,
      height: this.__height,
      assetId: this.__assetId,
    };
  }

  getAlt() {
    return this.getLatest().__alt;
  }

  setAlt(alt: string) {
    this.getWritable().__alt = alt;
  }

  createDOM() {
    return document.createElement("span");
  }

  updateDOM() {
    return false;
  }

  isInline() {
    return true;
  }

  decorate() {
    return <ImageComponent nodeKey={this.__key} src={this.__src} alt={this.__alt} width={this.__width} height={this.__height} />;
  }
}

export function $createImageNode({ src, alt, width, height, assetId }: Omit<SerializedImageNode, "type" | "version">) {
  return $applyNodeReplacement(new ImageNode(src, alt, width, height, assetId));
}

export function $isImageNode(node: unknown): node is ImageNode {
  return node instanceof ImageNode;
}

function ImageComponent({ nodeKey, ...image }: { nodeKey: NodeKey; src: string; alt: string; width: number; height: number }) {
  const [editor] = useLexicalComposerContext();
  const editable = useLexicalEditable();
  const [isSelected, setSelected, clearSelection] = useLexicalNodeSelection(nodeKey);
  const ref = useRef<HTMLImageElement>(null);

  // Clicking an image selects it, which shows the toolbar's "Alt text" button.
  useEffect(() => {
    if (!editable) return;
    return editor.registerCommand(
      CLICK_COMMAND,
      (event) => {
        if (event.target !== ref.current) return false;
        if (!event.shiftKey) clearSelection();
        setSelected(true);
        return true;
      },
      COMMAND_PRIORITY_LOW,
    );
  }, [editor, editable, clearSelection, setSelected]);

  return (
    <img
      ref={ref}
      {...image}
      draggable={false}
      // block: each image sits on its own line, never beside text or another image.
      className={`my-2 block h-auto max-w-full ${isSelected ? "outline-2 outline-offset-2 outline-ring" : ""}`}
    />
  );
}
