const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../server/app');

let dir, server, base, bundle;

before(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'avitotype-'));
  bundle = createApp({ dbPath: path.join(dir, 'test.db'), quiet: true });
  server = bundle.app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  bundle.db.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

test('GET /api/health отвечает 200 и состоянием базы', async () => {
  const res = await fetch(`${base}/api/health`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.status, 'ok');
  assert.equal(data.db, 'ok');
  assert.equal(typeof data.uptime, 'number');
});
