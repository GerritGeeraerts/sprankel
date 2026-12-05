// Cloudflare Worker entry point. env.DB is the D1 database (see wrangler.jsonc).
import { handle, SCHEMA } from './app.js';

let schemaReady = null; // create the table once per Worker instance

function d1Store(db) {
  return {
    async addNote(text) {
      return db.prepare('INSERT INTO notes (text) VALUES (?) RETURNING id, text, created_at').bind(text).first();
    },
    async listNotes() {
      const { results } = await db.prepare('SELECT id, text, created_at FROM notes ORDER BY id DESC').all();
      return results;
    },
  };
}

export default {
  async fetch(request, env) {
    schemaReady ??= env.DB.prepare(SCHEMA).run().catch((err) => {
      schemaReady = null;
      throw err;
    });
    await schemaReady;
    return handle(request, d1Store(env.DB));
  },
};
