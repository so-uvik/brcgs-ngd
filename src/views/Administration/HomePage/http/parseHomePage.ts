import type { HomePage } from "./homePageApi";

export interface SavedPage {
  homepageId: string;
  /** Lexical JSON as text; "" for a page nobody has saved yet. */
  content: string;
  notice: string | null;
}

/** What the GET routes send. The page has arrived both inside an outer `content` and without it. */
export type HomePageResponse = { content: SavedPage } | SavedPage;

export function parseHomePage(data: HomePageResponse): HomePage {
  const page = "homepageId" in data ? data : data.content;
  return {
    // An image's `src` is its plain blob address; `sasUrl` is the signed one, which the browser can load.
    content: page.content ? JSON.parse(page.content, (_key, value) => (value?.sasUrl ? { ...value, src: value.sasUrl } : value)) : null,
    notice: page.notice ?? "",
  };
}
