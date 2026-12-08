// shortcut: stand-in for the repo's redux setError action.
export default function setError(message: string) {
  return { type: "SET_ERROR", message };
}
