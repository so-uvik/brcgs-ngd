/**
 * This folder has no backend, so this answers the home page routes in the browser, in the real one's format.
 * Everything is kept in memory and lost on refresh. Only main.tsx imports it, so the real app never loads it.
 * It checks a save the way the backend should (see the README).
 */
import MockAdapter from "axios-mock-adapter";
import type { SerializedEditorState } from "lexical";
import axiosApi from "../../../../components/Api/Axios";
import BackendServices from "../../../../components/Api/BackendService";
import type { HomePage } from "./homePageApi";
import type { SavedPage } from "./parseHomePage";

type ContentNode = { type: string; children?: ContentNode[]; src?: string; sasUrl?: string; assetId?: string; upload?: string };

/** Page id → what was saved. A page nobody has saved yet isn't in here. */
const pages = new Map<string, HomePage>();

/** Stands in for blob storage: asset id → object URL. */
const blobs = new Map<string, string>();

function imageNodes(content: SerializedEditorState | null): ContentNode[] {
  const found: ContentNode[] = [];
  const visit = (node: ContentNode) => {
    if (node.type === "image") found.push(node);
    node.children?.forEach(visit);
  };
  if (content) visit(content.root as ContentNode);
  return found;
}

/** What a GET sends for a page. An image's `src` can't be loaded, as its blob is private; its `sasUrl` can. */
function savedPage(id: string): SavedPage {
  const { content, notice } = structuredClone(pages.get(id)) ?? { content: null, notice: null };
  imageNodes(content).forEach((node) => {
    node.src = `https://blob.invalid/${node.assetId}`;
    node.sasUrl = blobs.get(node.assetId!);
  });
  return { homepageId: id, content: content ? JSON.stringify(content) : "", notice };
}

const DASHBOARD = BackendServices.DASHBOARD_SERVICE.DASHBOARD;

if (import.meta.env.DEV) {
  const mock = new MockAdapter(axiosApi, { onNoMatch: "passthrough", delayResponse: 400 });

  // shortcut: the Home tab shows the page saved last; the real backend picks the page for the user's role.
  let lastSavedId = "1";
  // Sent without the outer `content`, so both forms parseHomePage accepts are used here.
  mock.onGet(`${BackendServices.USER_SERVICE.USER}/getUserHomePage`).reply(() => [200, savedPage(lastSavedId)]);

  mock.onGet(new RegExp(`${DASHBOARD}/getHomePageById/[^/]+$`)).reply((config) => [200, { content: savedPage(config.url!.split("/").pop()!) }]);

  mock.onPut(`${DASHBOARD}/SaveHomePage`).reply((config) => {
    const form = config.data as FormData;
    const id = form.get("id") as string;
    const content = JSON.parse(form.get("content") as string) as SerializedEditorState;
    const before = new Set(imageNodes(pages.get(id)?.content ?? null).map((node) => node.assetId));
    const uploaded = new Map<string, string>(); // file part name → asset id, so an image pasted twice is stored once

    for (const node of imageNodes(content)) {
      if (node.assetId) {
        // An image can only stay if it was already on this page.
        if (!before.has(node.assetId)) return [400, "Unknown image"];
        continue;
      }
      const file = form.get(node.upload ?? "");
      if (!(file instanceof File) || !["image/png", "image/jpeg"].includes(file.type) || file.size > 5 * 1024 * 1024) {
        return [400, "Bad image"];
      }
      if (!uploaded.has(node.upload!)) {
        const assetId = crypto.randomUUID();
        blobs.set(assetId, URL.createObjectURL(file));
        uploaded.set(node.upload!, assetId);
      }
      node.assetId = uploaded.get(node.upload!);
      delete node.upload;
    }

    pages.set(id, { content, notice: form.get("notice") as string });
    lastSavedId = id;
    // Only after the content is saved, delete the images it no longer uses.
    const after = new Set(imageNodes(content).map((node) => node.assetId));
    before.forEach((assetId) => {
      if (assetId && !after.has(assetId)) {
        URL.revokeObjectURL(blobs.get(assetId)!);
        blobs.delete(assetId);
      }
    });
    return [204];
  });
}
