const http = require('http');
const assert = require('assert');
const { openDb } = require('./db');
const { createHandler } = require('./server');

const db = openDb(':memory:');
const server = http.createServer(createHandler(db)).listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  try {
    assert.deepStrictEqual(await (await fetch(`${base}/health`)).json(), { status: 'ok' });

    // Empty at start
    assert.deepStrictEqual(await (await fetch(`${base}/notes`)).json(), []);

    // Save via JSON API
    const res = await fetch(`${base}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Eerste notitie' }),
    });
    assert.strictEqual(res.status, 201);
    assert.strictEqual((await res.json()).text, 'Eerste notitie');

    // Save via HTML form
    const form = await fetch(`${base}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'text=Tweede+%3Cnotitie%3E',
      redirect: 'manual',
    });
    assert.strictEqual(form.status, 303);

    // Read back, newest first
    const notes = await (await fetch(`${base}/notes`)).json();
    assert.deepStrictEqual(notes.map((n) => n.text), ['Tweede <notitie>', 'Eerste notitie']);

    // Page shows notes, HTML-escaped
    const page = await (await fetch(`${base}/`)).text();
    assert.ok(page.includes('Tweede &lt;notitie&gt;'));

    // Empty text is rejected
    const bad = await fetch(`${base}/notes`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"text":"  "}',
    });
    assert.strictEqual(bad.status, 400);

    console.log('All tests passed');
  } catch (err) {
    console.error(err);
    process.exitCode = 1;
  } finally {
    server.close();
    db.close();
  }
});
