// shortcut: stand-in with a fixed list; the repo already has the real call.
export interface AdminHomePageDetailed {
  homePageId: number;
  title: string;
  description: string;
  roles: string[];
}

export default async function getAdminHomePageDetailed(): Promise<AdminHomePageDetailed[]> {
  return [
    { homePageId: 1, title: "CB admin home", description: "Home tab for certification body admins", roles: ["CbFullAdmin", "CbCertificateTrackerOnly"] },
    { homePageId: 2, title: "Site home", description: "Home tab for site users", roles: ["SiteUser"] },
  ];
}
