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
This folder has no backend: a placeholder in the browser (`fakeHomePageBackend.ts`, loaded by `main.tsx`)
answers the home page calls and forgets everything on refresh.

Tests (the save request, reading a page, the font-size rule and the column width rule): `node --test src/views/Administration/HomePage/http/buildSaveForm.test.ts src/views/Administration/HomePage/http/parseHomePage.test.ts src/components/RichTextEditor/fontSize.test.ts src/components/RichTextEditor/ColumnsNode.test.ts`

## What to copy into the real repo

New:
- `src/components/RichTextEditor/` – editor, read-only viewer, image node, columns, toolbar (text style Normal/Heading 1–3, font-size dial 8–72 px, bold/italic/underline, lists, link, image, two columns with a width dial of 15–85% and an optional shaded background).
- `src/components/ui/` – shadcn alert-dialog, button, input, label, checkbox, dialog, select, sheet, toast, toggle (skip any you already have).
- `src/views/Administration/HomePage/EditHomePageSheet/`
- `src/views/Administration/HomePage/http/homePageApi.ts`, `buildSaveForm.ts` and `parseHomePage.ts` (+ their tests)

If you copied an earlier version, delete `http/fakeHomePageBackend.ts` from the real repo, and `HOME_PAGE` from
`src/components/Api/BackendService.ts` unless something else there uses it.

Changed:
- `src/views/Administration/HomePage/index.tsx` – `edit/:id` route for the Sheet.
- `src/views/Administration/HomePage/DashboardTable/index.tsx` – `<Outlet />` for the Sheet, and each row's
  `id` from `homepageId` (lowercase "p", as the real list returns it). Replace the whole file: it no longer
  calls a `getHomePageColumns` function.
- `.../DashboardTable/models/HomePageRow.ts` – adds `id` (a GUID string).
- `.../DashboardTable/models/HomePageColumns.tsx` – the title is a React Router `Link` to `edit/:id`
  (the repo's `LinkText` doesn't navigate there). It passes the title to the editor, as the backend sends none.
- `src/views/HomeManagement/Index.tsx` – shows the content with the viewer instead of raw HTML.
- `homePageApi.ts` sends the save as `multipart/form-data`: `axiosApi` defaults to JSON, and axios would
  otherwise turn the form into JSON and drop the image files.
- `package.json` – adds `@lexical/link`, `@lexical/list`, `@lexical/selection` and `@lexical/utils`; TypeScript 7.

Messages use the app's `Toast` component (`components/Toast`). The "saved" one is shown by the Home Page table, passed up through `<Outlet context>`, because the editor closes as it saves.

Stand-ins for files this folder doesn't have (don't copy these): `src/App.tsx`, `src/main.tsx`,
`ContentPage`, `Paths`, `Common/Tab`, `DataTable`, `Authentication/Auth.ts`,
`PublicDirectory/components/LoadingOverlay.tsx`, `Dashboard/DashboardTable`, `DashboardNew`, `DashboardEdit`,
`getAdminHomePageDetailed.ts`, `fakeHomePageBackend.ts`, the Vite/TS config, and what the real `Api/Axios.ts`
imports: `Api/ContentType.ts`, `Api/HttpStatus.ts`, `Api/getErrorMessage.ts`, `components/App/App.ts`,
`store/error/actions/setError.ts`.

## Backend routes (ASP.NET)

**`GET DashboardService/api/dashboard/getHomePageById/{id}`** (admin) and
**`GET UserService/api/User/getUserHomePage`** (the signed-in user's page) return the page below. It is
read with or without the outer `content`.

```json
{ "content": { "homepageId": "…", "content": "{ \"root\": … }", "notice": "…" | null } }
```

- The inner `content` is Lexical JSON as text, or `""` for a page nobody has saved yet.
- Each `image` node needs its `assetId`, or the page can't be saved again, and a `sasUrl`: a read-only SAS
  URL for its blob, valid for about an hour (requests use a bearer token, so `<img>` can't authenticate).
  Without a `sasUrl` the image shows as broken: the storage account refuses `src`, the plain blob address.

**`PUT DashboardService/api/dashboard/SaveHomePage`** – `multipart/form-data`:
- `id`: the page's `homepageId`.
- `content`: Lexical JSON as a string. Each image node has either `assetId` (already stored) or
  `upload` naming a file part (new). `src` is never sent, so a stored image's address has to be kept or
  looked up by its `assetId`. Look for image nodes at any depth: they can sit inside lists and columns.
- `notice`: plain text, "" for none.
- `image-<uuid>`: one part per new file.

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
