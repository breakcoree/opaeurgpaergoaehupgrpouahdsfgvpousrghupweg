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

test('GET /api/products отдаёт одиннадцать вещей', async () => {
  const res = await fetch(`${base}/api/products`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.total, 11);
  assert.equal(data.items.length, 11);
  const jacket = data.items.find((p) => p.id === 'at-001');
  assert.equal(jacket.code, 'AT-001');
  assert.equal(jacket.price, 7000);
  assert.ok(Array.isArray(jacket.defects));
  assert.equal(typeof jacket.measurements[0].label, 'string');
});

test('фильтры и поиск работают на сервере', async () => {
  const shoes = await (await fetch(`${base}/api/products?category=shoes`)).json();
  assert.equal(shoes.total, 2);
  assert.ok(shoes.items.some((p) => p.id === 'at-002'));
  assert.ok(shoes.items.some((p) => p.id === 'at-011'));

  const knitwear = await (await fetch(`${base}/api/products?category=knitwear`)).json();
  assert.equal(knitwear.total, 3);

  const accessories = await (await fetch(`${base}/api/products?category=accessories`)).json();
  assert.equal(accessories.total, 2);

  const sold = await (await fetch(`${base}/api/products?status=sold`)).json();
  assert.equal(sold.total, 1);
  assert.equal(sold.items[0].id, 'at-003');

  const search = await (await fetch(`${base}/api/products?q=дафлкот`)).json();
  assert.equal(search.total, 1);
  assert.equal(search.items[0].id, 'at-001');

  const asc = await (await fetch(`${base}/api/products?sort=price-asc`)).json();
  const prices = asc.items.map((p) => p.price);
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
  assert.ok(prices.includes(3000));
  assert.ok(prices.includes(7000));
  assert.ok(prices.includes(18000));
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

  const longPickup = await postOrder(
    orderBody({
      items: [{ productId: 'at-004' }],
      customer: { ...orderBody().customer, address: 'x'.repeat(200) },
      delivery: 'pickup',
    }),
  );
  assert.equal(longPickup.status, 201);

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

test('заказы видны только своему клиенту', async () => {
  const created = await (await postOrder(orderBody())).json();
  const own = await (
    await fetch(`${base}/api/orders`, {
      headers: { 'X-Client-Id': CLIENT },
    })
  ).json();
  assert.equal(own.items.length, 1);
  assert.equal(own.items[0].id, created.order.id);

  const other = await (
    await fetch(`${base}/api/orders`, {
      headers: { 'X-Client-Id': '22222222-2222-4222-8222-222222222222' },
    })
  ).json();
  assert.equal(other.items.length, 0);

  const foreign = await fetch(`${base}/api/orders/${created.order.id}`, {
    headers: { 'X-Client-Id': '22222222-2222-4222-8222-222222222222' },
  });
  assert.equal(foreign.status, 404);
});

test('отмена возвращает вещь и повторная отмена даёт 409', async () => {
  const { order } = await (
    await postOrder(orderBody({ items: [{ productId: 'at-001' }] }))
  ).json();

  const cancel = await fetch(`${base}/api/orders/${order.id}/cancel`, {
    method: 'PATCH',
    headers: { 'X-Client-Id': CLIENT },
  });
  assert.equal(cancel.status, 200);
  assert.equal((await cancel.json()).order.status, 'cancelled');

  const product = await (await fetch(`${base}/api/products/at-001`)).json();
  assert.equal(product.product.status, 'available');

  const again = await fetch(`${base}/api/orders/${order.id}/cancel`, {
    method: 'PATCH',
    headers: { 'X-Client-Id': CLIENT },
  });
  assert.equal(again.status, 409);
  assert.equal((await again.json()).error.code, 'ORDER_NOT_CANCELLABLE');

  const reorder = await postOrder(orderBody({ items: [{ productId: 'at-001' }] }));
  assert.equal(reorder.status, 201);
});

test('сообщение сохраняется и валидируется', async () => {
  const res = await fetch(`${base}/api/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Client-Id': CLIENT,
    },
    body: JSON.stringify({
      name: 'Иван',
      email: 'ivan@example.com',
      text: 'Хочу спросить про дафлкот',
    }),
  });
  assert.equal(res.status, 201);
  const { message } = await res.json();
  assert.ok(message.id);
  assert.ok(message.createdAt);

  const short = await fetch(`${base}/api/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Client-Id': CLIENT,
    },
    body: JSON.stringify({ name: 'И', email: 'nope', text: 'ой' }),
  });
  assert.equal(short.status, 400);
  const fields = (await short.json()).error.fields;
  assert.ok(fields.name);
  assert.ok(fields.email);
  assert.ok(fields.text);
});

test('неизвестный API отдаёт JSON 404, заголовки на месте', async () => {
  const res = await fetch(`${base}/api/nope`);
  assert.equal(res.status, 404);
  assert.equal((await res.json()).error.code, 'NOT_FOUND');
  assert.match(res.headers.get('content-security-policy'), /default-src 'self'/);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
});

test('заказ переживает рестарт сервера', async () => {
  const dbPath = path.join(dir, 'persist.db');
  let first, firstServer, second, secondServer;

  try {
    first = createApp({ dbPath, quiet: true });
    firstServer = first.app.listen(0);
    await new Promise((resolve) => firstServer.once('listening', resolve));
    const firstBase = `http://127.0.0.1:${firstServer.address().port}`;

    const res = await fetch(`${firstBase}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Client-Id': CLIENT,
      },
      body: JSON.stringify(orderBody({ items: [{ productId: 'at-001' }] })),
    });
    assert.equal(res.status, 201);
    const { order } = await res.json();

    await new Promise((resolve) => firstServer.close(resolve));
    firstServer = null;
    first.db.close();
    first = null;

    second = createApp({ dbPath, quiet: true });
    secondServer = second.app.listen(0);
    await new Promise((resolve) => secondServer.once('listening', resolve));
    const secondBase = `http://127.0.0.1:${secondServer.address().port}`;

    const restored = await fetch(`${secondBase}/api/orders/${order.id}`, {
      headers: { 'X-Client-Id': CLIENT },
    });
    assert.equal(restored.status, 200);
    assert.equal((await restored.json()).order.number, order.number);
  } finally {
    if (firstServer) await new Promise((resolve) => firstServer.close(resolve));
    if (first) first.db.close();
    if (secondServer) await new Promise((resolve) => secondServer.close(resolve));
    if (second) second.db.close();
  }
});

test('битый JSON даёт 400 без стектрейса', async () => {
  const res = await fetch(`${base}/api/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Client-Id': CLIENT,
    },
    body: '{bad',
  });
  assert.equal(res.status, 400);
  const data = await res.json();
  assert.equal(data.error.code, 'VALIDATION_ERROR');
  assert.equal(data.error.stack, undefined);
});
