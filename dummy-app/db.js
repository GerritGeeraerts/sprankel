// SQLite database using Node's built-in node:sqlite module (Node 22+).
const { DatabaseSync } = require('node:sqlite');

function openDb(file = process.env.DB_FILE || 'data.db') {
  const db = new DatabaseSync(file);
  db.exec(`CREATE TABLE IF NOT EXISTS notes (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    text       TEXT    NOT NULL,
    created_at TEXT    NOT NULL DEFAULT (datetime('now'))
  )`);
  const insert = db.prepare('INSERT INTO notes (text) VALUES (?)');
  const selectAll = db.prepare('SELECT id, text, created_at FROM notes ORDER BY id DESC');
  const selectOne = db.prepare('SELECT id, text, created_at FROM notes WHERE id = ?');

  return {
    addNote(text) {
      const { lastInsertRowid } = insert.run(text);
      return { ...selectOne.get(lastInsertRowid) };
    },
    listNotes() {
      return selectAll.all().map((row) => ({ ...row }));
    },
    close() {
      db.close();
    },
  };
}

module.exports = { openDb };
