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

test('GET /api/products отдаёт три вещи', async () => {
  const res = await fetch(`${base}/api/products`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.total, 3);
  assert.equal(data.items.length, 3);
  const jacket = data.items.find((p) => p.id === 'at-001');
  assert.equal(jacket.code, 'AT-001');
  assert.equal(jacket.price, 7000);
  assert.ok(Array.isArray(jacket.defects));
  assert.equal(typeof jacket.measurements[0].label, 'string');
});

test('фильтры и поиск работают на сервере', async () => {
  const shoes = await (await fetch(`${base}/api/products?category=shoes`)).json();
  assert.equal(shoes.total, 1);
  assert.equal(shoes.items[0].id, 'at-002');

  const sold = await (await fetch(`${base}/api/products?status=sold`)).json();
  assert.equal(sold.items[0].id, 'at-003');

  const search = await (await fetch(`${base}/api/products?q=дафлкот`)).json();
  assert.equal(search.total, 1);
  assert.equal(search.items[0].id, 'at-001');

  const asc = await (await fetch(`${base}/api/products?sort=price-asc`)).json();
  assert.deepEqual(asc.items.map((p) => p.price), [3000, 5000, 7000]);
});

test('неизвестная сортировка даёт 400', async () => {
  const res = await fetch(`${base}/api/products?sort=bad`);
  assert.equal(res.status, 400);
  const data = await res.json();
  assert.equal(data.error.code, 'VALIDATION_ERROR');
  assert.ok(data.error.fields.sort);
});

test('GET /api/products/:id отдаёт вещь или 404', async () => {
  const ok = await fetch(`${base}/api/products/at-001`);
  assert.equal(ok.status, 200);
  const one = await ok.json();
  assert.equal(one.product.title, 'Дафлкот на меху');

  const missing = await fetch(`${base}/api/products/nope`);
  assert.equal(missing.status, 404);
  assert.equal((await missing.json()).error.code, 'NOT_FOUND');
});
