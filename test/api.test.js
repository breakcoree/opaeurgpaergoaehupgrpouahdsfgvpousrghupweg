const { test, before, after, beforeEach } = require('node:test');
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

const CLIENT = '11111111-1111-4111-8111-111111111111';

function orderBody(overrides = {}) {
  return {
    items: [{ productId: 'at-001' }, { productId: 'at-002' }],
    customer: {
      name: 'Иван',
      phone: '+7 900 000-00-00',
      email: 'ivan@example.com',
      city: 'Москва',
      address: 'ул. Примерная, 1',
      comment: '',
    },
    delivery: 'courier',
    ...overrides,
  };
}

async function postOrder(body, clientId = CLIENT) {
  return fetch(`${base}/api/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Client-Id': clientId,
    },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  bundle.repo.resetDemoData();
});

test('заказ создаётся, сумма считается по базе', async () => {
  const res = await postOrder(orderBody());
  assert.equal(res.status, 201);
  const { order } = await res.json();
  assert.equal(order.status, 'new');
  assert.equal(order.items.length, 2);
  assert.equal(order.subtotal, 12000);
  assert.equal(order.shipping, 0);
  assert.equal(order.total, 12000);
  assert.match(order.number, /^AT-\d{8}-\d{4}$/);

  const jacket = await (await fetch(`${base}/api/products/at-001`)).json();
  assert.equal(jacket.product.status, 'sold');
});

test('цена из запроса игнорируется', async () => {
  const body = orderBody({
    items: [{ productId: 'at-001', price: 1 }],
    delivery: 'courier',
  });
  const res = await postOrder(body);
  assert.equal(res.status, 201);
  const { order } = await res.json();
  assert.equal(order.subtotal, 7000);
  assert.equal(order.shipping, 500);
  assert.equal(order.total, 7500);
});

test('без клиентского id заказ не создаётся', async () => {
  const res = await postOrder(orderBody(), '');
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error.code, 'VALIDATION_ERROR');
});

test('пустая корзина и плохой email дают ошибки по полям', async () => {
  const empty = await postOrder(orderBody({ items: [] }));
  assert.equal(empty.status, 400);
  assert.ok((await empty.json()).error.fields.items);

  const badEmail = await postOrder(
    orderBody({
      customer: { ...orderBody().customer, email: 'nope' },
    }),
  );
  assert.equal(badEmail.status, 400);
  assert.ok((await badEmail.json()).error.fields.email);
});

test('самовывоз не требует адреса, курьер требует', async () => {
  const pickup = await postOrder(
    orderBody({
      customer: { ...orderBody().customer, address: '' },
      delivery: 'pickup',
    }),
  );
  assert.equal(pickup.status, 201);
  assert.equal((await pickup.json()).order.shipping, 0);

  const courier = await postOrder(
    orderBody({
      customer: { ...orderBody().customer, address: '' },
      delivery: 'courier',
    }),
  );
  assert.equal(courier.status, 400);
  assert.ok((await courier.json()).error.fields.address);
});

test('проданную вещь заказать нельзя', async () => {
  const res = await postOrder(orderBody({ items: [{ productId: 'at-003' }] }));
  assert.equal(res.status, 409);
  assert.equal((await res.json()).error.code, 'PRODUCT_SOLD');
});

test('два параллельных заказа одной вещи: один успех, один 409', async () => {
  const body = orderBody({ items: [{ productId: 'at-001' }] });
  const responses = await Promise.all([postOrder(body), postOrder(body)]);
  const statuses = responses.map((r) => r.status).sort();
  assert.deepEqual(statuses, [201, 409]);
});
