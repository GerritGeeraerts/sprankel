// Dummy app: a tiny HTTP server that saves and reads notes in SQLite.
const http = require('http');
const { openDb } = require('./db');

const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1e5) reject(new Error('Body too large'));
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function renderPage(notes) {
  const items = notes.map((n) => `<li>${escape(n.text)} <small>(${escape(n.created_at)})</small></li>`).join('\n');
  return `<!DOCTYPE html>
<html lang="nl"><head><meta charset="utf-8"><title>Notities</title></head>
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

function createHandler(db) {
  return async function handler(req, res) {
    try {
      const url = new URL(req.url, 'http://localhost');

      if (req.method === 'GET' && url.pathname === '/health') {
        return sendJson(res, 200, { status: 'ok' });
      }

      if (req.method === 'GET' && url.pathname === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(renderPage(db.listNotes()));
      }

      if (req.method === 'GET' && url.pathname === '/notes') {
        return sendJson(res, 200, db.listNotes());
      }

      if (req.method === 'POST' && url.pathname === '/notes') {
        const raw = await readBody(req);
        const isJson = (req.headers['content-type'] || '').includes('application/json');
        const text = (isJson ? JSON.parse(raw || '{}').text : new URLSearchParams(raw).get('text')) || '';
        if (!text.trim()) return sendJson(res, 400, { error: 'text is required' });

        const note = db.addNote(text.trim());
        if (isJson) return sendJson(res, 201, note);
        res.writeHead(303, { Location: '/' }); // form post: go back to the page
        return res.end();
      }

      sendJson(res, 404, { error: 'not found' });
    } catch (err) {
      sendJson(res, 400, { error: err.message });
    }
  };
}

if (require.main === module) {
  const port = process.env.PORT || 3000;
  const db = openDb();
  http.createServer(createHandler(db)).listen(port, () => console.log(`Listening on http://localhost:${port}`));
}

module.exports = { createHandler };
