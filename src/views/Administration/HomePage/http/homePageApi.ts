import type { SerializedEditorState } from "lexical";
import axiosApi from "../../../../components/Api/Axios";
import BackendServices from "../../../../components/Api/BackendService";
import { buildSaveForm } from "./buildSaveForm";
// DEVELOPMENT ONLY: answers the endpoints below until the backend has them. Delete this line and the file then.
import "./fakeHomePageBackend";

const HOME_PAGE = BackendServices.DASHBOARD_SERVICE.HOME_PAGE;

export interface HomePage {
  title: string;
  /** Lexical JSON; each image node has a `src` the backend made for this load. Null until first saved. */
  content: SerializedEditorState | null;
  /** Plain text shown in a dismissible banner above the content; "" for none. */
  notice: string;
  /** The page's old HTML, sent only while `content` is null. */
  legacyHtml: string | null;
}
export interface HomePageContents {
  title: string;
  content: SerializedEditorState | null;
  notice: string;
 
}

/** Old pages carry their notice inside the HTML; move it into `notice`, as the new editor keeps it apart. */
function withLegacyNotice(page: HomePage): HomePage {
  if (page.content || !page.legacyHtml) return page;
  const doc = new DOMParser().parseFromString(page.legacyHtml, "text/html");
  const banner = doc.getElementById("notice-banner");
  if (!banner) return page;
  banner.querySelectorAll("a, button").forEach((element) => {
    if (element.textContent?.trim() === "Dismiss") element.remove();
  });
  const notice = banner.textContent?.replace(/\s+/g, " ").trim() ?? "";
  banner.remove();
  return { ...page, notice, legacyHtml: doc.body.innerHTML };
}


export async function getHomePage(id: string): Promise<HomePage> {
 
    const { data } = await axiosApi.get<HomePage>(`${HOME_PAGE}/${id}`);
  
  return withLegacyNotice(data);
}

export async function getHomePageNew(id: string) {
  //const { data } = await axiosApi.get<HomePage>(`${HOME_PAGE}/${id}`);
 const { data } = await axiosApi.get(
    `${BackendServices.DASHBOARD_SERVICE.DASHBOARD}/getHomePageById/${id}`
  );
 // return withLegacyNotice(data);
}


/** The signed-in user's page, for the Home tab. */
export async function getMyHomePage(): Promise<HomePage> {
  const { data } = await axiosApi.get<HomePage>(`${HOME_PAGE}/mine`);
  return withLegacyNotice(data);
}

export async function saveHomePage(id: string, content: SerializedEditorState, notice: string, images: Map<string, File>) {
 
  const form = buildSaveForm(content, notice, images,id);

  const response = await axiosApi.put(
          `${BackendServices.DASHBOARD_SERVICE.DASHBOARD}/SaveHomePage`
       , buildSaveForm(content, notice, images,id), {
    headers: { "Content-Type": "multipart/form-data" },
  });
}
