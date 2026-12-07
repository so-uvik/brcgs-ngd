// shortcut: stand-in for the repo's LoadingOverlay.
export default function LoadingOverlay({ isLoading }: { isLoading: boolean }) {
  return isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : null;
}
