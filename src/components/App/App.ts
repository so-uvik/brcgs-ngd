// shortcut: stand-in for the repo's App module; this folder has no redux store, so global errors only go to the console.
export function dispatch(action: unknown) {
  console.warn("Global error", action);
}
