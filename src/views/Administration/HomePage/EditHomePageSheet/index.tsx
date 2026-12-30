import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useOutletContext, useParams } from "react-router-dom";
import type { LexicalEditor } from "lexical";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import RichTextEditor from "../../../../components/RichTextEditor/RichTextEditor";
import { PATH_ADMINISTRATION } from "../../../../components/Paths/paths";
import { getHomePage, saveHomePage, type HomePage } from "../http/homePageApi";

/** Opened by the route `edit/:id` under the Home Page table. */
export default function EditHomePageSheet() {
  const { id = "" } = useParams();
  // The backend sends no title, so the table's link passes it; a pasted address has none.
  const title: string = useLocation().state?.title ?? "home page";
  // From the table's <Outlet>: the table shows the toast, as this sheet closes on save.
  const showSaved = useOutletContext<(message: string) => void>();
  const navigate = useNavigate();
  const [page, setPage] = useState<HomePage | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [notice, setNotice] = useState("");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  const editorRef = useRef<LexicalEditor | null>(null);
  const [images] = useState(() => new Map<string, File>());

  useEffect(() => {
    let current = true;
    getHomePage(id).then(
      (loaded) => {
        if (!current) return;
        setPage(loaded);
        setNotice(loaded.notice);
      },
      (error) => {
        console.error("Loading the home page failed", error);
        if (current) setLoadFailed(true);
      },
    );
    return () => {
      current = false;
    };
  }, [id]);

  // New images live only in this sheet; free them when it closes.
  useEffect(() => () => images.forEach((_, src) => URL.revokeObjectURL(src)), [images]);

  const leave = () => navigate(`${PATH_ADMINISTRATION}/home`);

  // Cancel, the X, Escape and clicking outside all come here.
  const close = () => (dirty ? setConfirmingDiscard(true) : leave());

  const save = async () => {
    if (!editorRef.current) return;
    setSaving(true);
    setSaveFailed(false);
    try {
      await saveHomePage(id, editorRef.current.getEditorState().toJSON(), notice.trim(), images);
    } catch (error) {
      console.error("Saving the home page failed", error);
      setSaveFailed(true);
      setSaving(false);
      return;
    }
    // Outside the try: only a failed request may show "Saving failed".
    showSaved(`“${title}” saved. Users see it after refreshing.`);
    leave();
  };

  const changed = () => {
    setDirty(true);
    setSaveFailed(false);
  };

  return (
    <Sheet open onOpenChange={(open) => !open && close()}>
      <SheetContent side="right" className="w-full data-[side=right]:sm:max-w-4xl">
        <SheetHeader>
          <SheetTitle>Edit: {title}</SheetTitle>
          <SheetDescription>Saving publishes the page straight away.</SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-4">
          {loadFailed ? (
            <p role="alert" className="text-sm text-destructive">
              The page couldn't be loaded. Close this panel and try again.
            </p>
          ) : !page ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : (
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="home-page-notice">Notice banner</Label>
                <Input
                  id="home-page-notice"
                  value={notice}
                  placeholder="Shown above the content until the user dismisses it. Leave empty for none."
                  onChange={(event) => {
                    setNotice(event.target.value);
                    changed();
                  }}
                />
              </div>
              <RichTextEditor
                content={page.content}
                images={images}
                editorRef={editorRef}
                onChange={changed}
              />
            </div>
          )}
        </div>

        <SheetFooter className="flex-row items-center justify-end">
          {saveFailed && (
            <p role="alert" className="mr-auto text-sm text-destructive">
              Saving failed. Your changes are still here, so you can try again.
            </p>
          )}
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button onClick={save} disabled={!page || saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </SheetFooter>

        {/* Inside the Sheet, so it opens as the Sheet's child and the Sheet stays open behind it. */}
        <AlertDialog open={confirmingDiscard} onOpenChange={setConfirmingDiscard}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Discard your changes?</AlertDialogTitle>
              <AlertDialogDescription>
                You haven't saved your changes to this page. If you close the editor now, they'll be lost.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep editing</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={leave}>
                Discard changes
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SheetContent>
    </Sheet>
  );
}
