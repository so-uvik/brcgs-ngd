// shortcut: stand-in with a fixed list; the repo already has the real call.
export interface AdminHomePageDetailed {
  homepageId: string; // the real list spells it with a lowercase "p"
  title: string;
  description: string;
  roles: string[];
}

export default async function getAdminHomePageDetailed(): Promise<AdminHomePageDetailed[]> {
  return [
    { homepageId: "1", title: "CB admin home", description: "Home tab for certification body admins", roles: ["CbFullAdmin", "CbCertificateTrackerOnly"] },
    { homepageId: "2", title: "Site home", description: "Home tab for site users", roles: ["SiteUser"] },
  ];
}
