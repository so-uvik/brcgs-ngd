/**
 * DEVELOPMENT ONLY: answers the home page endpoints in the browser until the backend has them.
 * Everything is kept in memory and lost on refresh. Delete this file, and its import in homePageApi.ts,
 * once the real endpoints exist. It checks a save the way the backend should (see the README).
 */
import MockAdapter from "axios-mock-adapter";
import type { SerializedEditorState } from "lexical";
import axiosApi from "../../../../components/Api/Axios";
import BackendServices from "../../../../components/Api/BackendService";
import type { HomePage } from "./homePageApi";

type ContentNode = { type: string; children?: ContentNode[]; src?: string; assetId?: string; upload?: string };

const pages = new Map<string, HomePage>([
  [
    "1",
    {
      title: "CB admin home",
      content: null,
      notice: "",
      legacyHtml: `
        <div id="notice-banner"><p>The Directory will be down for maintenance on Saturday 12 December, 08:00–10:00 GMT.</p><a href="#">Dismiss</a></div>
        <h2>Welcome to the Directory</h2>
        <p>Use <b>Search</b> to find certified sites, and <i>Certificates</i> to check one is still valid.</p>
        <ul><li>Track your audits</li><li>Download certificates</li></ul>
        <p>Read more on the <a href="https://www.brcgs.com">BRCGS website</a>.</p>`,
    },
  ],
  ["2", { title: "Site home", content: null, notice: "", legacyHtml: null }],
]);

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

/** What a GET returns: the backend gives each image a URL it can be loaded from (a signed blob URL for real). */
function withImageUrls(page: HomePage): HomePage {
  const content = structuredClone(page.content);
  imageNodes(content).forEach((node) => (node.src = blobs.get(node.assetId!)));
  return { ...page, content };
}

const HOME_PAGE = BackendServices.DASHBOARD_SERVICE.HOME_PAGE;

if (import.meta.env.DEV) {
  const mock = new MockAdapter(axiosApi, { onNoMatch: "passthrough", delayResponse: 400 });

  // Ids come from the real admin list, so any id gets a page; one not seen before starts empty.
  const pageFor = (url: string): [string, HomePage] => {
    const id = decodeURIComponent(url.split("/").pop()!);
    if (!pages.has(id)) pages.set(id, { title: `Home page ${id}`, content: null, notice: "", legacyHtml: null });
    return [id, pages.get(id)!];
  };

  // shortcut: the Home tab shows the page saved last (page 1 until then); the backend picks the page for the user's role.
  let lastSavedId = "1";
  mock.onGet(`${HOME_PAGE}/mine`).reply(() => [200, withImageUrls(pages.get(lastSavedId)!)]);

  mock.onGet(new RegExp(`${HOME_PAGE}/[^/]+$`)).reply((config) => [200, withImageUrls(pageFor(config.url!)[1])]);

  mock.onPut(new RegExp(`${HOME_PAGE}/[^/]+$`)).reply((config) => {
    const [id, page] = pageFor(config.url!);
    const form = config.data as FormData;
    const content = JSON.parse(form.get("content") as string) as SerializedEditorState;
    const before = new Set(imageNodes(page.content).map((node) => node.assetId));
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

    pages.set(id, { ...page, content, notice: String(form.get("notice") ?? ""), legacyHtml: null });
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
