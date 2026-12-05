// Tests the app with a local in-memory SQLite (Node 22's node:sqlite).
import assert from 'node:assert';
import { test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { handle, SCHEMA } from '../src/app.js';

function sqliteStore() {
  const db = new DatabaseSync(':memory:');
  db.exec(SCHEMA);
  return {
    async addNote(text) {
      return { ...db.prepare('INSERT INTO notes (text) VALUES (?) RETURNING id, text, created_at').get(text) };
    },
    async listNotes() {
      return db.prepare('SELECT id, text, created_at FROM notes ORDER BY id DESC').all().map((r) => ({ ...r }));
    },
  };
}

const call = (store, path, init) => handle(new Request(`http://localhost${path}`, init), store);

test('save and read notes', async () => {
  const store = sqliteStore();
  assert.deepStrictEqual(await (await call(store, '/health')).json(), { status: 'ok' });
  assert.deepStrictEqual(await (await call(store, '/notes')).json(), []);

  const res = await call(store, '/notes', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: 'Eerste notitie' }),
  });
  assert.strictEqual(res.status, 201);
  assert.strictEqual((await res.json()).text, 'Eerste notitie');

  const form = await call(store, '/notes', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'text=Tweede+%3Cnotitie%3E',
  });
  assert.strictEqual(form.status, 303);

  const notes = await (await call(store, '/notes')).json();
  assert.deepStrictEqual(notes.map((n) => n.text), ['Tweede <notitie>', 'Eerste notitie']);

  const page = await (await call(store, '/')).text();
  assert.ok(page.includes('Tweede &lt;notitie&gt;'));
});

test('rejects empty text and unknown routes', async () => {
  const store = sqliteStore();
  const bad = await call(store, '/notes', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"text":"  "}',
  });
  assert.strictEqual(bad.status, 400);
  assert.strictEqual((await call(store, '/nope')).status, 404);
});
