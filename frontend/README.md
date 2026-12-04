# Qaryati Frontend

React 19 + Vite + TypeScript website for the Qaryati API, in Arabic (right-to-left) and English, with light and dark themes.

Live: https://tasneemsawalha.github.io/Qaryati-Database/

> The course evaluates the backend; this UI is an optional addition that uses only the public `/api/v1` endpoints.

## Features

| Page | What it does | API used |
|---|---|---|
| Villages (`/`) | Search (Arabic / English / alternative names), filter by governorate, sort, paginate | `GET /villages` |
| Village details | Identity & names, geography, history with sources | `GET /villages/{id}` |
| Population tab | Population history per year and source; sources that disagree are shown side by side | `/villages/{id}/population` |
| Events / Landmarks / Heritage / Economy / Facilities tabs | Typed knowledge entries; events shown as a timeline | `/villages/{id}/entries?kind=` |
| Change history tab (VERIFIER/ADMIN) | Audit log with before/after snapshots | `GET /villages/{id}/audit` |
| Add / edit village (EDITOR/ADMIN) | Full form incl. aliases, nearby places, and coordinate suggestions from the external geocoding API | `POST/PATCH /villages`, `GET /geocoding` |
| Verify / delete buttons | Shown only to roles allowed to use them; send the record `version` (409 conflicts are explained to the user) | `POST .../verify`, `DELETE ...?version=` |
| Living map (`/map`) | Villages with sourced coordinates as circles sized by population in the chosen census year, with a ▶ timeline, governorate filter, ranking and a preview card (population chart, growth). Offline base map (Natural Earth, public domain). Villages without coordinates are listed separately | `GET /villages`, `/villages/{id}/population` |
| Statistics (`/stats`) | Villages per governorate (raw SQL endpoint) | `GET /villages/stats/by-governorate` |
| Login / register | Bearer-token session | `/auth/*` |
| Admin (`/admin`) | Change a user's role; import the real villages from `seed/real-villages.json` (skips existing ones, waits on rate limits) | `PATCH /auth/users/{id}/role`, `POST /villages`… |

The UI hides buttons the user's role cannot use, but the backend remains the authority: it enforces every permission itself.

## Run in development

Start the backend first (see the root README, API on http://localhost:3000), then:

```sh
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Vite proxies `/api` to `http://localhost:3000`
(override with `VITE_API_TARGET`), so no CORS change is needed.

## Language and theme

The header has a language switch (العربية / English) and a light/dark switch. Both are saved in `localStorage` and applied to `<html lang dir data-theme>` before the first paint. All interface text lives next to its translation (`t('…', '…')` from `src/prefs.tsx`); village content stays as written in its sources (Arabic).

## Public build (GitHub Pages)

`.github/workflows/pages.yml` builds this folder and publishes it on GitHub Pages on every push to `main` that touches the frontend. Settings used by the build:

| Variable | Value | Why |
|---|---|---|
| `VITE_API_BASE` | `https://qaryati-api.onrender.com/api/v1` (or the `API_BASE` repository variable) | The site and the API are on different hosts |
| `VITE_HASH_ROUTER` | `1` | Pages cannot rewrite deep links, so routes use `#/…` |
| `PAGES_BASE` | `/<repository name>/` | Pages serves the site from a sub-path |

One-time setup by the repository owner:

1. **Settings → Pages → Source: GitHub Actions.**
2. On Render, add `https://tasneemsawalha.github.io` to the API's `CORS_ORIGINS` environment variable (comma-separated, keep the existing values), then redeploy.
3. Sign in on the website as an Admin and use **Admin → Import the real villages** if the database is empty.

## Run with Docker

From the repository root:

```sh
docker compose up --build -d
```

The UI is served by nginx on http://localhost:8080 and forwards `/api` to the `api` container.

## Structure

```
src/
  api/        client.ts (fetch + error mapping), endpoints.ts, types.ts
  components/ shared UI, population/entries/audit sections
  pages/      one file per route
  auth.tsx    session state and role checks
  prefs.tsx   language (ar/en) and theme (light/dark)
  labels.ts   bilingual labels for enums and governorates, number/date formatting
  importSeed.ts  admin import of the real villages through the API
```
