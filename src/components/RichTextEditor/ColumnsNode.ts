import {
  $applyNodeReplacement,
  ElementNode,
  type EditorConfig,
  type LexicalNode,
  type NodeKey,
  type SerializedElementNode,
  type Spread,
} from "lexical";
import { $unwrapNode } from "@lexical/utils";

export const MIN_COLUMN_WIDTH = 15;
export const MAX_COLUMN_WIDTH = 85;
const DEFAULT_COLUMN_WIDTH = 70;

/**
 * A column width the toolbar's dial could set: a whole % from 15 to 85.
 * Saved content is checked too, as it comes from the backend.
 */
export function columnWidth(value: unknown): number {
  const width = Math.round(Number(value));
  return Number.isFinite(width) ? Math.min(MAX_COLUMN_WIDTH, Math.max(MIN_COLUMN_WIDTH, width)) : DEFAULT_COLUMN_WIDTH;
}

export type SerializedColumnsNode = Spread<{ width: number }, SerializedElementNode>;
export type SerializedColumnNode = Spread<{ shaded: boolean }, SerializedElementNode>;

/** Two columns side by side. `width` is the left column's share in %; the right column has the rest. */
export class ColumnsNode extends ElementNode {
  __width: number;

  static getType() {
    return "columns";
  }

  static clone(node: ColumnsNode) {
    return new ColumnsNode(node.__width, node.__key);
  }

  static importJSON(json: SerializedColumnsNode) {
    return $createColumnsNode(json.width).updateFromJSON(json);
  }

  constructor(width: unknown = DEFAULT_COLUMN_WIDTH, key?: NodeKey) {
    super(key);
    this.__width = columnWidth(width);
  }

  exportJSON(): SerializedColumnsNode {
    return { ...super.exportJSON(), width: this.getWidth() };
  }

  getWidth() {
    return this.getLatest().__width;
  }

  setWidth(width: number) {
    this.getWritable().__width = columnWidth(width);
    return this;
  }

  createDOM(config: EditorConfig) {
    const dom = document.createElement("div");
    dom.className = config.theme.columns ?? "";
    setTracks(dom, this.__width);
    return dom;
  }

  updateDOM(prevNode: ColumnsNode, dom: HTMLElement) {
    if (prevNode.__width !== this.__width) setTracks(dom, this.__width);
    return false;
  }

  isShadowRoot() {
    return true;
  }

  canBeEmpty() {
    return false;
  }
}

// minmax(0, …): a wide image or a long word can't push a column past its share.
function setTracks(dom: HTMLElement, width: number) {
  dom.style.gridTemplateColumns = `minmax(0, ${width}fr) minmax(0, ${100 - width}fr)`;
}

/** One of the two columns; it can be shaded. */
export class ColumnNode extends ElementNode {
  __shaded: boolean;

  static getType() {
    return "column";
  }

  static clone(node: ColumnNode) {
    return new ColumnNode(node.__shaded, node.__key);
  }

  static importJSON(json: SerializedColumnNode) {
    return $createColumnNode(json.shaded === true).updateFromJSON(json);
  }

  constructor(shaded = false, key?: NodeKey) {
    super(key);
    this.__shaded = shaded;
  }

  exportJSON(): SerializedColumnNode {
    return { ...super.exportJSON(), shaded: this.isShaded() };
  }

  isShaded() {
    return this.getLatest().__shaded;
  }

  setShaded(shaded: boolean) {
    this.getWritable().__shaded = shaded;
    return this;
  }

  createDOM(config: EditorConfig) {
    const dom = document.createElement("div");
    dom.className = columnClass(config, this.__shaded);
    return dom;
  }

  updateDOM(prevNode: ColumnNode, dom: HTMLElement, config: EditorConfig) {
    if (prevNode.__shaded !== this.__shaded) dom.className = columnClass(config, this.__shaded);
    return false;
  }

  isShadowRoot() {
    return true;
  }
}

function columnClass(config: EditorConfig, shaded: boolean) {
  return [config.theme.column, shaded && config.theme.columnShaded].filter(Boolean).join(" ");
}

export function $createColumnsNode(width?: unknown) {
  return $applyNodeReplacement(new ColumnsNode(width));
}

export function $createColumnNode(shaded = false) {
  return $applyNodeReplacement(new ColumnNode(shaded));
}

export function $isColumnsNode(node: LexicalNode | null | undefined): node is ColumnsNode {
  return node instanceof ColumnsNode;
}

export function $isColumnNode(node: LexicalNode | null | undefined): node is ColumnNode {
  return node instanceof ColumnNode;
}

/** Replaces the columns with their content: the left column's, then the right's. */
export function $removeColumns(columns: ColumnsNode) {
  for (const column of columns.getChildren()) if ($isColumnNode(column)) $unwrapNode(column);
  $unwrapNode(columns);
}
