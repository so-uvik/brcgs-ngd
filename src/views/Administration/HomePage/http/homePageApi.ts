import type { SerializedEditorState } from "lexical";
import axiosApi from "../../../../components/Api/Axios";
import BackendServices from "../../../../components/Api/BackendService";
import { buildSaveForm } from "./buildSaveForm";
import { parseHomePage, type HomePageResponse } from "./parseHomePage";

const DASHBOARD = BackendServices.DASHBOARD_SERVICE.DASHBOARD;

export interface HomePage {
  /** Lexical JSON; each saved image has an `assetId` and a `src` it can be loaded from. Null until first saved. */
  content: SerializedEditorState | null;
  /** Plain text shown in a dismissible banner above the content; "" for none. */
  notice: string;
}

/** For the admin editing a page. */
export async function getHomePage(id: string): Promise<HomePage> {
  const { data } = await axiosApi.get<HomePageResponse>(`${DASHBOARD}/getHomePageById/${id}`);
  return parseHomePage(data);
}

/** The signed-in user's page, for the Home tab. */
export async function getMyHomePage(): Promise<HomePage> {
  const { data } = await axiosApi.get<HomePageResponse>(`${BackendServices.USER_SERVICE.USER}/getUserHomePage`);
  return parseHomePage(data);
}

/** Saves the page; it goes live straight away. See buildSaveForm for the request body. */
export async function saveHomePage(id: string, content: SerializedEditorState, notice: string, images: Map<string, File>) {
  // axiosApi defaults to JSON, which makes axios turn FormData into JSON and drop the image files.
  await axiosApi.put(`${DASHBOARD}/SaveHomePage`, buildSaveForm(content, notice, images, id), {
    headers: { "Content-Type": "multipart/form-data" },
  });
}
