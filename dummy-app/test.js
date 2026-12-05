const http = require('http');
const assert = require('assert');
const { handler } = require('./server');

const server = http.createServer(handler).listen(0, async () => {
  const { port } = server.address();
  const get = (path) => fetch(`http://localhost:${port}${path}`);
  assert.strictEqual(await (await get('/')).text(), 'Hallo van de Sprankel dummy app!\n');
  assert.deepStrictEqual(await (await get('/health')).json(), { status: 'ok' });
  console.log('All tests passed');
  server.close();
});
