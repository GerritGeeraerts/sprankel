// The app: routes and HTML. Works with any "store" that has addNote/listNotes,
// so it runs on Cloudflare (D1) and in the tests (local SQLite).

export const SCHEMA = `CREATE TABLE IF NOT EXISTS notes (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  text       TEXT    NOT NULL,
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))
)`;

const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const json = (data, status = 200) => Response.json(data, { status });

function renderPage(notes) {
  const items = notes.map((n) => `<li>${escape(n.text)} <small>(${escape(n.created_at)})</small></li>`).join('\n');
  return `<!DOCTYPE html>
<html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Notities</title></head>
<body>
<h1>Notities</h1>
<form method="post" action="/notes">
  <input name="text" required maxlength="500" placeholder="Nieuwe notitie">
  <button type="submit">Opslaan</button>
</form>
<ul>
${items || '<li>Nog geen notities.</li>'}
</ul>
</body></html>`;
}

export async function handle(request, store) {
  const url = new URL(request.url);
  try {
    if (request.method === 'GET' && url.pathname === '/health') return json({ status: 'ok' });

    if (request.method === 'GET' && url.pathname === '/') {
      return new Response(renderPage(await store.listNotes()), {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }

    if (request.method === 'GET' && url.pathname === '/notes') return json(await store.listNotes());

    if (request.method === 'POST' && url.pathname === '/notes') {
      const isJson = (request.headers.get('content-type') || '').includes('application/json');
      const text = String((isJson ? (await request.json()).text : (await request.formData()).get('text')) || '').trim();
      if (!text) return json({ error: 'text is required' }, 400);
      if (text.length > 500) return json({ error: 'text is too long (max 500)' }, 400);

      const note = await store.addNote(text);
      if (isJson) return json(note, 201);
      return new Response(null, { status: 303, headers: { Location: '/' } }); // form: back to the page
    }

    return json({ error: 'not found' }, 404);
  } catch (err) {
    return json({ error: err.message }, 400);
  }
}
