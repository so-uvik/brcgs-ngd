import { useCallback, useEffect, useState } from "react";
import Toast from "../Toast";
import {
  $getNodeByKey,
  $getRoot,
  $getSelection,
  $insertNodes,
  COMMAND_PRIORITY_HIGH,
  COMMAND_PRIORITY_LOW,
  createCommand,
  PASTE_COMMAND,
  type LexicalCommand,
  type NodeKey,
} from "lexical";
import { DRAG_DROP_PASTE } from "@lexical/rich-text";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { mergeRegister } from "@lexical/utils";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { $createImageNode, $isImageNode } from "./ImageNode";

/** Asks for alt text, then inserts the images at the cursor. */
export const ADD_IMAGES_COMMAND: LexicalCommand<File[]> = createCommand("ADD_IMAGES_COMMAND");
/** Opens the alt text dialog for an image already in the content. */
export const EDIT_IMAGE_ALT_COMMAND: LexicalCommand<NodeKey> = createCommand("EDIT_IMAGE_ALT_COMMAND");

export const IMAGE_TYPES = ["image/png", "image/jpeg"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

type NewImage = { file: File; src: string; width: number; height: number };
type AltRequest = { src: string; alt: string; isNew: boolean };

/** The image, or why the file can't be added. The backend checks the same rules. */
async function readImage(file: File): Promise<NewImage | string> {
  if (!IMAGE_TYPES.includes(file.type)) return `“${file.name}” can't be added. Only PNG and JPEG images are allowed.`;
  if (file.size > MAX_IMAGE_BYTES) return `“${file.name}” is larger than 5 MB.`;
  try {
    // Decoding also catches a file that's been renamed to .png but isn't an image.
    const bitmap = await createImageBitmap(file);
    const image = { file, src: URL.createObjectURL(file), width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return image;
  } catch {
    return `“${file.name}” couldn't be read as an image.`;
  }
}

/**
 * New images stay in the browser until the page is saved: `images` maps each one's object URL to its file.
 * Whoever owns `images` revokes the URLs when the editor closes.
 */
export default function ImagePlugin({ images }: { images: Map<string, File> }) {
  const [editor] = useLexicalComposerContext();
  const [waiting, setWaiting] = useState<NewImage[]>([]);
  const [editing, setEditing] = useState<{ key: NodeKey; src: string; alt: string } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  // Stable, as Toast re-shows its message whenever `close` changes.
  const closeProblem = useCallback(() => setProblem(null), []);

  useEffect(
    () =>
      mergeRegister(
        editor.registerCommand(
          ADD_IMAGES_COMMAND,
          (files) => {
            Promise.all(files.map(readImage)).then((read) => {
              const problems = read.filter((result) => typeof result === "string");
              if (problems.length) setProblem(problems.join(" "));
              const added = read.filter((result) => typeof result !== "string");
              setWaiting((current) => [...current, ...added]);
            });
            return true;
          },
          COMMAND_PRIORITY_LOW,
        ),
        // Dropped files, and pasted files with nothing else on the clipboard.
        editor.registerCommand(
          DRAG_DROP_PASTE,
          (files) => editor.dispatchCommand(ADD_IMAGES_COMMAND, files),
          COMMAND_PRIORITY_LOW,
        ),
        // A browser's "Copy image" also puts the image's HTML on the clipboard, which would paste nothing,
        // since only uploaded images are allowed. Office apps add plain text, so their pastes stay text.
        editor.registerCommand(
          PASTE_COMMAND,
          (event) => {
            const clipboard = event instanceof ClipboardEvent ? event.clipboardData : null;
            if (!clipboard?.files.length || clipboard.types.includes("text/plain")) return false;
            event.preventDefault();
            return editor.dispatchCommand(ADD_IMAGES_COMMAND, [...clipboard.files]);
          },
          COMMAND_PRIORITY_HIGH,
        ),
        editor.registerCommand(
          EDIT_IMAGE_ALT_COMMAND,
          (key) => {
            const node = $getNodeByKey(key);
            if (!$isImageNode(node)) return false;
            setEditing({ key, src: node.__src, alt: node.getAlt() });
            return true;
          },
          COMMAND_PRIORITY_LOW,
        ),
      ),
    [editor],
  );

  const next = waiting[0];
  const request: AltRequest | null = editing ? { ...editing, isNew: false } : next ? { src: next.src, alt: "", isNew: true } : null;

  const save = (alt: string) => {
    if (editing) {
      editor.update(() => {
        const node = $getNodeByKey(editing.key);
        if ($isImageNode(node)) node.setAlt(alt);
      });
      setEditing(null);
      return;
    }
    images.set(next.src, next.file);
    editor.update(() => {
      if (!$getSelection()) $getRoot().selectEnd();
      $insertNodes([$createImageNode({ src: next.src, alt, width: next.width, height: next.height })]);
    });
    setWaiting((current) => current.slice(1));
  };

  const cancel = () => {
    if (editing) return setEditing(null);
    URL.revokeObjectURL(next.src);
    setWaiting((current) => current.slice(1));
  };

  return (
    <>
      <Toast open={problem !== null} message={problem ?? ""} type="error" close={closeProblem} />
      {request && <AltTextDialog key={request.src} request={request} onSave={save} onCancel={cancel} />}
    </>
  );
}

function AltTextDialog({ request, onSave, onCancel }: { request: AltRequest; onSave: (alt: string) => void; onCancel: () => void }) {
  const [alt, setAlt] = useState(request.alt);
  const [decorative, setDecorative] = useState(!request.isNew && request.alt === "");
  const valid = decorative || alt.trim() !== "";

  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (valid) onSave(decorative ? "" : alt.trim());
          }}
        >
          <DialogHeader>
            <DialogTitle>{request.isNew ? "Describe this image" : "Edit alt text"}</DialogTitle>
            <DialogDescription>Screen readers read this out to people who can't see the image.</DialogDescription>
          </DialogHeader>
          <img src={request.src} alt="" className="max-h-48 justify-self-start rounded-md border object-contain" />
          <div className="grid gap-2">
            <Label htmlFor="image-alt">Alt text</Label>
            <Input
              id="image-alt"
              value={decorative ? "" : alt}
              disabled={decorative}
              onChange={(event) => setAlt(event.target.value)}
              autoFocus
            />
          </div>
          <div className="flex items-center gap-2">
            <Checkbox id="image-decorative" checked={decorative} onCheckedChange={(checked) => setDecorative(checked)} />
            <Label htmlFor="image-decorative">Decorative image, no description needed</Label>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" disabled={!valid}>
              {request.isNew ? "Insert image" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
