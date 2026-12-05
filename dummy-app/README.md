# Dummy app

A tiny Node.js app (Node 22+, no dependencies) that saves and reads notes in a
SQLite database, using Node's built-in `node:sqlite`. Separate from the website.

```bash
npm start   # http://localhost:3000
npm test    # uses an in-memory database
```

The database is the file `data.db` (change it with `DB_FILE=...`); it is created
on first start and not committed.

| Route | What it does |
|---|---|
| `GET /` | Page with a form to add a note and the list of saved notes |
| `GET /notes` | All notes as JSON, newest first |
| `POST /notes` | Save a note: JSON `{"text": "..."}` or a form field `text` |
| `GET /health` | `{"status":"ok"}` |
