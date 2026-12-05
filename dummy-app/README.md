# Dummy app

A tiny Cloudflare Worker that saves and reads notes in a Cloudflare D1
(SQLite) database. Separate from the website. Pushing to `main` deploys it
(Cloudflare Workers Builds on the Worker `sprankel`, using `../wrangler.jsonc`).

| Route | What it does |
|---|---|
| `GET /` | Page with a form to add a note and the list of saved notes |
| `GET /notes` | All notes as JSON, newest first |
| `POST /notes` | Save a note: JSON `{"text": "..."}` or a form field `text` |
| `GET /health` | `{"status":"ok"}` |

The `notes` table is created by the Worker itself on first use.

## Files

```
src/app.js        routes + HTML (works with any store)
src/worker.js     Cloudflare entry point, uses the D1 binding env.DB
test/app.test.js  tests, using a local in-memory SQLite
../wrangler.jsonc Worker name + D1 database, at the repo root (name must match the dashboard)
```

## Local

```bash
npm install
npm test
npm run dev    # http://localhost:8787 with a local D1 database
```
