import type { SerializedEditorState } from "lexical";
import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { CleanupPlugin, contentNodes, contentTheme, LegacyHtmlPlugin } from "./content";

/** Shows saved content read-only, or a page's old HTML when it has none yet. */
export default function RichTextViewer({ content, legacyHtml }: { content: SerializedEditorState | null; legacyHtml: string | null }) {
  return (
    <LexicalComposer
      initialConfig={{
        namespace: "HomePageViewer",
        editable: false,
        nodes: contentNodes,
        theme: contentTheme,
        editorState: content ? JSON.stringify(content) : undefined,
        onError: (error) => {
          throw error;
        },
      }}
    >
      <RichTextPlugin contentEditable={<ContentEditable className="text-base outline-none" />} ErrorBoundary={LexicalErrorBoundary} />
      <CleanupPlugin />
      {!content && legacyHtml && <LegacyHtmlPlugin html={legacyHtml} />}
    </LexicalComposer>
  );
}
