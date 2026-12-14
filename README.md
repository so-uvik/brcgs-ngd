# Home page editor

Admins edit each role's Home tab in **Administration → Home Page**: clicking a page's title opens a
Sheet with a notice banner field and a Lexical rich text editor. Saving publishes straight away;
users see it on the Home tab after a refresh.

## Run it

```
npm install --ignore-scripts --legacy-peer-deps
npm run dev
```

`--ignore-scripts` skips the husky `prepare` script, which expects the real repo's folders.
There is no backend: a placeholder in the browser answers the home page calls and forgets everything
on refresh.

Tests (the save request, the font-size rule and the column width rule): `node --test src/views/Administration/HomePage/http/buildSaveForm.test.ts src/components/RichTextEditor/fontSize.test.ts src/components/RichTextEditor/ColumnsNode.test.ts`

## What to copy into the real repo

New:
- `src/components/RichTextEditor/` – editor, read-only viewer, image node, columns, toolbar (text style Normal/Heading 1–3, font-size dial 8–72 px, bold/italic/underline, lists, link, image, two columns with a width dial of 15–85% and an optional shaded background).
- `src/components/ui/` – shadcn alert-dialog, button, input, label, checkbox, dialog, select, sheet, toast, toggle (skip any you already have).
- `src/views/Administration/HomePage/EditHomePageSheet/`
- `src/views/Administration/HomePage/http/homePageApi.ts`, `buildSaveForm.ts` (+ its test)
- `src/views/Administration/HomePage/http/fakeHomePageBackend.ts` – development only; delete it and its
  import in `homePageApi.ts` once the endpoints below exist.

Changed:
- `src/components/Api/BackendService.ts` – `HOME_PAGE` on DashboardService.
- `src/views/Administration/HomePage/index.tsx` – `edit/:id` route for the Sheet.
- `src/views/Administration/HomePage/DashboardTable/index.tsx` – `<Outlet />` for the Sheet, and each row's
  `id` from `homepageId` (lowercase "p", as the real list returns it). Replace the whole file: it no longer
  calls a `getHomePageColumns` function.
- `.../DashboardTable/models/HomePageRow.ts` – adds `id` (a GUID string).
- `.../DashboardTable/models/HomePageColumns.tsx` – the title is a React Router `Link` to `edit/:id`
  (the repo's `LinkText` doesn't navigate there).
- `src/views/HomeManagement/Index.tsx` – shows the content with the viewer instead of raw HTML.
- `homePageApi.ts` sends the save as `multipart/form-data`: `axiosApi` defaults to JSON, and axios would
  otherwise turn the form into JSON and drop the image files.
- `package.json` – adds `@lexical/link`, `@lexical/list`, `@lexical/selection` and `@lexical/utils`; TypeScript 7.

Messages use the app's `Toast` component (`components/Toast`). The "saved" one is shown by the Home Page table, passed up through `<Outlet context>`, because the editor closes as it saves.

Stand-ins for files this folder doesn't have (don't copy these): `src/App.tsx`, `src/main.tsx`,
`ContentPage`, `Paths`, `Common/Tab`, `DataTable`, `Authentication/Auth.ts`,
`PublicDirectory/components/LoadingOverlay.tsx`, `Dashboard/DashboardTable`, `DashboardNew`, `DashboardEdit`,
`getAdminHomePageDetailed.ts`, the Vite/TS config, and what the real `Api/Axios.ts`
imports: `Api/ContentType.ts`, `Api/HttpStatus.ts`, `Api/getErrorMessage.ts`, `components/App/App.ts`,
`store/error/actions/setError.ts`.

## Backend contract (ASP.NET, to build)

All under `DashboardService/api/HomePage`.

**`GET /{id}`** (admin) and **`GET /mine`** (the signed-in user's page) return:

```json
{ "title": "…", "content": { "root": … } | null, "notice": "…", "legacyHtml": "…" | null }
```

- `content` is Lexical JSON. Before returning it, give each `image` node a `src`: a read-only SAS URL
  for its blob, valid for about an hour (requests use a bearer token, so `<img>` can't authenticate).
- `legacyHtml` is the page's old HTML, only while `content` is null. The frontend converts it and moves
  the `#notice-banner` text into the notice field.

**`PUT /{id}`** – `multipart/form-data`:
- `content`: Lexical JSON as a string. Each image node has either `assetId` (already stored) or
  `upload` naming a file part (new). `src` is never sent. Look for image nodes at any depth: they can
  sit inside lists and columns.
- `notice`: plain text, "" for none.
- `image-1`, `image-2`, …: the new files.

On save:
1. Check each file: PNG or JPEG by its first bytes, at most 5 MB; every `upload` has a part. Put
   `[RequestSizeLimit(15_000_000)]` on the action.
2. Read the page's current content and list its `assetId`s. Reject any `assetId` in the new content
   that isn't in that list, so a page can't point at someone else's blob.
3. Upload the new files to blob storage and replace each `upload` with its new `assetId`.
4. Save the content and notice. If this fails, delete the blobs from step 3.
5. Then delete the blobs the old content had and the new one doesn't. Doing it last means a failure
   leaves an unused blob, never a page with a missing image.
6. Optional: a nightly job deletes blobs no page refers to that are over a day old.

`fakeHomePageBackend.ts` follows these steps, so it can be read as a reference.
