# Voxiom

A browser-based, one-time 3D modeling workspace. Create or import a Voxiom project, edit it locally, and export it when finished. No account or cloud project storage is required.

## Stack

- Vite — frontend development and production build
- Three.js — 3D viewport and scene rendering
- IndexedDB — local project autosave in the current browser
- Cloudflare Workers Static Assets — serves the built frontend and the Worker API

## Local development

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
```

Vite writes the production site to `dist/`. The Cloudflare Worker configuration in `wrangler.jsonc` serves that directory as static assets and handles `/api/*` requests in `src/worker.js`.

## Cloudflare Workers Builds

Connect this repository to the existing Worker named `voxiom`.

- Production branch: the repository's default branch (`main`)
- Build command: `npm run build`
- Deploy command: use the detected Wrangler configuration / default Workers Builds deployment
- Root directory: repository root
- Build output directory: `dist` (declared in `wrangler.jsonc`)

Do not create an R2 or D1 binding for the current project-storage design.

## Current project format

Voxiom project exports use the `.voxiom` extension and contain JSON scene data. The browser autosaves the active project to IndexedDB. Browser storage is local to that browser profile and can be cleared by the user or browser settings, so users should export backups.

## API

- `GET /api/health` — Worker health check.
