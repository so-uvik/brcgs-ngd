// shortcut: stand-in for the repo's Auth module; only what the home page table needs.
const ROLE_LABELS: Record<string, string> = {
  CbFullAdmin: "CB Full Admin",
  CbCertificateTrackerOnly: "CB Certificate Tracker Only",
  SiteUser: "Site User",
};

export function getRoleLabel(role: string): string {
  return ROLE_LABELS[role] ?? role;
}

// Axios.ts only calls these on /private pages, which this folder doesn't have.
export async function getAccessToken(): Promise<string> {
  return "dev-token";
}

export async function verifyAuth(): Promise<void> {}
