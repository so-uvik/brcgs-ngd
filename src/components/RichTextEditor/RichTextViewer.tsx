import type { SerializedEditorState } from "lexical";
import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { CleanupPlugin, contentNodes, contentTheme } from "./content";

/** Shows saved content read-only; empty for a page that has none yet. */
export default function RichTextViewer({ content }: { content: SerializedEditorState | null }) {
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
    </LexicalComposer>
  );
}
