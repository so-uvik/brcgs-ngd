import type { RefObject } from "react";
import type { LexicalEditor, SerializedEditorState } from "lexical";
import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { EditorRefPlugin } from "@lexical/react/LexicalEditorRefPlugin";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { ListPlugin } from "@lexical/react/LexicalListPlugin";
import { OnChangePlugin } from "@lexical/react/LexicalOnChangePlugin";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { CleanupPlugin, contentNodes, contentTheme, LegacyHtmlPlugin } from "./content";
import ImagePlugin from "./ImagePlugin";
import OpenLinkPlugin from "./OpenLinkPlugin";
import ToolbarPlugin from "./ToolbarPlugin";

export interface RichTextEditorProps {
  /** Saved content, or null for a page that has none yet. */
  content: SerializedEditorState | null;
  /** A page's old HTML, used only when it has no saved content. */
  legacyHtml: string | null;
  /** New images' files by object URL; see ImagePlugin. */
  images: Map<string, File>;
  /** Gives the parent the editor, to read its content when saving. */
  editorRef: RefObject<LexicalEditor | null>;
  /** Called on every change the admin makes. */
  onChange: () => void;
}

export default function RichTextEditor({ content, legacyHtml, images, editorRef, onChange }: RichTextEditorProps) {
  return (
    <LexicalComposer
      initialConfig={{
        namespace: "HomePageEditor",
        nodes: contentNodes,
        theme: contentTheme,
        editorState: content ? JSON.stringify(content) : undefined,
        onError: (error) => {
          throw error;
        },
      }}
    >
      <div className="rounded-md border">
        <ToolbarPlugin />
        {/* text-base, as in RichTextViewer: the font-size dial must mean the same here and on the Home tab. */}
        <RichTextPlugin
          contentEditable={<ContentEditable aria-label="Home page content" className="min-h-80 p-4 text-base outline-none" />}
          ErrorBoundary={LexicalErrorBoundary}
        />
      </div>
      <HistoryPlugin />
      <ListPlugin />
      <CleanupPlugin />
      {!content && legacyHtml && <LegacyHtmlPlugin html={legacyHtml} />}
      <ImagePlugin images={images} />
      <OpenLinkPlugin />
      <EditorRefPlugin editorRef={editorRef} />
      <OnChangePlugin ignoreSelectionChange onChange={onChange} />
    </LexicalComposer>
  );
}
