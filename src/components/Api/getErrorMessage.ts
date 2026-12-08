// shortcut: stand-in for the repo's getErrorMessage.
export default function getErrorMessage(status?: number, method?: string) {
  return `Request failed: ${method?.toUpperCase()} ${status ?? "no response"}`;
}
