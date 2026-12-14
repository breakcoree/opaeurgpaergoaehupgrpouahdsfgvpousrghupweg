const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../server/app');
const { createAuth } = require('../server/auth');

let dir, server, base, bundle, buyer, other, seller, admin;

before(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'avitotype-'));
  bundle = createApp({ dbPath: path.join(dir, 'test.db'), quiet: true });
  server = bundle.app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  buyer = await register(base, 'buyer@example.com');
  other = await register(base, 'other@example.com');
  await createAuth(bundle.db).createUser({}, 'seller', { demo: true });
  const ownerSession = await api(base, '/auth/login', {
    method: 'POST', body: { email: 'owner', password: 'owner' },
  });
  assert.equal(ownerSession.status, 200);
  seller = ownerSession.headers.get('set-cookie').split(';')[0];
  await createAuth(bundle.db).createUser({}, 'admin', { demo: true });
  admin = await login(base, 'admin', 'admin');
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
const PASSWORD = 'test-password';

function api(origin, route, { cookie = '', body, method = 'GET' } = {}) {
  const headers = { Cookie: cookie };
  if (body) headers['Content-Type'] = 'application/json';
  return fetch(origin + '/api' + route, {
    method, headers, body: body && JSON.stringify(body),
  });
}

async function register(origin, email) {
  const res = await api(origin, '/auth/register', {
    method: 'POST', body: { email, password: PASSWORD },
  });
  assert.equal(res.status, 201);
  return res.headers.get('set-cookie').split(';')[0];
}

async function login(origin, email, password = PASSWORD) {
  const res = await api(origin, '/auth/login', {
    method: 'POST', body: { email, password },
  });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/);
  return res.headers.get('set-cookie').split(';')[0];
}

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

async function postOrder(body, cookie = buyer) {
  return fetch(`${base}/api/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Client-Id': CLIENT,
      Cookie: cookie,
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

test('один клиентский id без сессии не даёт оформить заказ', async () => {
  const res = await postOrder(orderBody(), '');
  assert.equal(res.status, 401);
  assert.equal((await res.json()).error.code, 'AUTH_REQUIRED');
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
      headers: { Cookie: buyer },
    })
  ).json();
  assert.equal(own.items.length, 1);
  assert.equal(own.items[0].id, created.order.id);

  const foreignOrders = await (
    await fetch(`${base}/api/orders`, {
      headers: { Cookie: other, 'X-Client-Id': CLIENT },
    })
  ).json();
  assert.equal(foreignOrders.items.length, 0);

  const foreign = await fetch(`${base}/api/orders/${created.order.id}`, {
    headers: { Cookie: other, 'X-Client-Id': CLIENT },
  });
  assert.equal(foreign.status, 404);
});

test('отмена возвращает вещь и повторная отмена даёт 409', async () => {
  const { order } = await (
    await postOrder(orderBody({ items: [{ productId: 'at-001' }] }))
  ).json();

  const cancel = await fetch(`${base}/api/orders/${order.id}/cancel`, {
    method: 'PATCH',
    headers: { Cookie: buyer },
  });
  assert.equal(cancel.status, 200);
  assert.equal((await cancel.json()).order.status, 'cancelled');

  const product = await (await fetch(`${base}/api/products/at-001`)).json();
  assert.equal(product.product.status, 'available');

  const again = await fetch(`${base}/api/orders/${order.id}/cancel`, {
    method: 'PATCH',
    headers: { Cookie: buyer },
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

    const cookie = await register(firstBase, 'persist@example.com');
    const res = await fetch(`${firstBase}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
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
      headers: { Cookie: cookie },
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

test('корзина сохраняется в аккаунте, скрыта от других и очищается после покупки', async () => {
  const product = '/cart/at-001';
  const added = await api(base, product, { cookie: buyer, method: 'PUT' });
  assert.equal(added.status, 200);
  assert.equal((await added.json()).items[0].productId, 'at-001');
  const secondSession = await login(base, 'buyer@example.com');
  assert.equal((await (await api(base, '/cart', { cookie: secondSession })).json()).items.length, 1);
  assert.equal((await (await api(base, '/cart', { cookie: other })).json()).items.length, 0);
  assert.equal((await api(base, '/cart', { cookie: seller })).status, 200);
  assert.equal((await postOrder(orderBody({ items: [{ productId: 'at-001' }] }))).status, 201);
  assert.equal((await (await api(base, '/cart', { cookie: buyer })).json()).items.length, 0);
  const logout = await api(base, '/auth/logout', { cookie: secondSession, method: 'POST' });
  assert.equal(logout.status, 204);
  assert.equal((await api(base, '/cart', { cookie: secondSession })).status, 401);
});

test('владелец управляет продажами, администратор управляет заказами', async () => {
  const listing = await api(base, '/seller/products', {
    cookie: seller, method: 'POST',
    body: { title: 'Тестовая вещь', description: 'Описание вещи', category: 'shoes', condition: 'A', size: '42', price: 6000 },
  });
  assert.equal(listing.status, 201);
  const { product } = await listing.json();
  const created = await postOrder(orderBody({ items: [{ productId: product.id }, { productId: 'at-001' }] }));
  assert.equal(created.status, 201);
  const { order } = await created.json();

  assert.equal((await api(base, '/orders', { cookie: seller })).status, 200);
  assert.equal((await api(base, '/seller', { cookie: buyer })).status, 403);
  const own = await (await api(base, '/seller', { cookie: seller })).json();
  assert.equal(own.products.find((item) => item.id === product.id).status, 'sold');
  assert.equal(own.sales.length, 2);
  assert.equal(own.sales.find((sale) => sale.title === product.title).price, 6000);
  assert.equal(own.sales[0].customer, undefined);
  assert.equal((await api(base, '/seller', { cookie: admin })).status, 403);
  assert.equal((await api(base, '/orders', { cookie: admin })).status, 403);
  assert.equal((await api(base, '/cart', { cookie: admin })).status, 403);
  assert.equal((await api(base, '/admin', { cookie: buyer })).status, 403);
  assert.equal((await api(base, '/seller/products', { method: 'POST', cookie: buyer })).status, 403);

  assert.equal((await api(base, '/admin', { cookie: seller })).status, 200);
  assert.equal((await api(base, '/auth/register', {
    method: 'POST', body: { email: 'fake-admin@example.com', password: PASSWORD, role: 'admin' },
  })).status, 400);
  const another = await postOrder(orderBody({ items: [{ productId: 'at-004' }] }), other);
  assert.equal(another.status, 201);
  const management = await (await api(base, '/admin', { cookie: admin })).json();
  const ownerHistory = await (await api(base, '/admin', { cookie: seller })).json();
  assert.deepEqual(ownerHistory.orders, management.orders);
  assert.deepEqual(management.orders.map((item) => item.email), ['other@example.com', 'buyer@example.com']);
  const buyerId = management.users.find((user) => user.email === 'buyer@example.com').id;
  assert.equal(management.orders.find((item) => item.id === order.id).userId, buyerId);
  assert.ok(management.users.some((user) => user.role === 'seller'));

  const detailsRoute = '/admin/orders/' + order.id;
  assert.equal((await api(base, detailsRoute, { cookie: buyer })).status, 403);
  const details = await (await api(base, detailsRoute, { cookie: admin })).json();
  assert.equal(details.items.length, 2);
  assert.equal(details.total, order.total);
  assert.equal(details.customer, undefined);
  assert.deepEqual(await (await api(base, detailsRoute, { cookie: seller })).json(), details);
  const cancel = await api(base, '/admin/orders/' + order.id + '/cancel', { method: 'PATCH', cookie: admin });
  assert.equal(cancel.status, 200);
  const after = await (await api(base, '/seller', { cookie: seller })).json();
  assert.ok(after.sales.filter((sale) => sale.number === order.number).every((sale) => sale.status === 'cancelled'));
  assert.equal(after.products.find((item) => item.id === product.id).status, 'available');
});

test('публичная регистрация продавца и второй аккаунт владельца запрещены', async () => {
  const signup = await api(base, '/auth/register', {
    method: 'POST', body: { email: 'fake-seller@example.com', password: PASSWORD, role: 'seller' },
  });
  assert.equal(signup.status, 400);
  await assert.rejects(createAuth(bundle.db).createUser({
    email: 'other-owner@example.com', password: PASSWORD,
  }, 'seller'), { code: 'OWNER_EXISTS' });

  const proxied = await fetch(base + '/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '203.0.113.1' },
    body: JSON.stringify({ email: 'admin', password: 'admin' }),
  });
  assert.equal(proxied.status, 401);
});

test('только владелец редактирует карточку и фото, а заказ хранит данные на момент покупки', async () => {
  const photo = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf2sAAAAASUVORK5CYII=';
  const original = {
    title: 'Пальто тестовое', category: 'outerwear', size: 'M', condition: 'A',
    price: 6000, description: 'Пальто для проверки редактирования', photo,
  };
  const creation = await api(base, '/seller/products', { method: 'POST', cookie: seller, body: original });
  assert.equal(creation.status, 201);
  const { product } = await creation.json();
  const firstPhoto = await fetch(base + product.image);
  assert.equal(firstPhoto.headers.get('content-type'), 'image/png');
  assert.deepEqual(Buffer.from(await firstPhoto.arrayBuffer()), Buffer.from(photo.split(',')[1], 'base64'));

  const purchase = await postOrder(orderBody({ items: [{ productId: product.id }] }));
  assert.equal(purchase.status, 201);
  const { order } = await purchase.json();
  const route = '/seller/products/' + product.id;
  const edited = { ...original, title: 'Обновлённое пальто', price: 7200 };
  assert.equal((await api(base, route, { method: 'PUT', cookie: buyer, body: edited })).status, 403);
  const bad = await api(base, route, {
    method: 'PUT', cookie: seller, body: { ...edited, photo: 'data:image/png;base64,ZGF0YQ==' },
  });
  assert.equal(bad.status, 400);
  const previous = await (await api(base, '/products/' + product.id)).json();
  assert.equal(previous.product.title, original.title);
  const update = await api(base, route, { method: 'PUT', cookie: seller, body: edited });
  assert.equal(update.status, 200);
  const current = (await update.json()).product;
  assert.equal(current.title, edited.title);
  assert.equal(current.price, 7200);
  assert.equal(current.status, 'sold');
  assert.notEqual(current.image, product.image);
  assert.equal((await fetch(base + product.image)).status, 200);
  const keepPhoto = await api(base, route, {
    method: 'PUT', cookie: seller, body: { ...edited, photo: undefined, price: 7300 },
  });
  assert.equal((await keepPhoto.json()).product.image, current.image);
  const history = (await (await api(base, '/orders/' + order.id, { cookie: buyer })).json()).order;
  assert.equal(history.items[0].title, original.title);
  assert.equal(history.items[0].price, 6000);
  assert.equal(history.items[0].image, product.image);
});

test('владелец сохраняет и очищает дефекты в карточке, пропущенное поле сохраняет список', async () => {
  const route = '/seller/products/at-001';
  const product = (await (await api(base, '/products/at-001')).json()).product;
  const { title, description, category, size, condition, price } = product;
  const fields = { title, description, category, size, condition, price };
  const withoutDefects = await api(base, route, { method: 'PUT', cookie: seller, body: fields });
  assert.equal(withoutDefects.status, 200);
  assert.deepEqual((await withoutDefects.json()).product.defects, product.defects);
  const updated = await api(base, route, {
    method: 'PUT', cookie: seller, body: { ...fields, description: undefined, defects: ['  зацепка на кармане  ', 'пятно на рукаве'] },
  });
  assert.equal(updated.status, 200);
  const saved = (await updated.json()).product;
  assert.deepEqual(saved.defects, ['зацепка на кармане', 'пятно на рукаве']);
  assert.equal(saved.description, description);

  const invalid = await api(base, route, {
    method: 'PUT', cookie: seller, body: { ...fields, defects: [32] },
  });
  assert.equal(invalid.status, 400);
  const live = (await (await api(base, '/products/at-001')).json()).product;
  assert.equal(live.defects.length, 2);
  const cleared = await api(base, route, {
    method: 'PUT', cookie: seller, body: { ...fields, defects: [] },
  });
  assert.deepEqual((await cleared.json()).product.defects, []);
  const created = await api(base, '/seller/products', {
    method: 'POST', cookie: seller, body: { ...fields, defects: ['потёртость на застёжке'] },
  });
  assert.equal(created.status, 201);
  assert.deepEqual((await created.json()).product.defects, ['потёртость на застёжке']);
});

test('только владелец убирает товар из каталога и корзин, сохраняя заказ', async () => {
  const productId = 'at-001';
  const listing = '/seller/products/' + productId;
  const cartItem = '/cart/' + productId;
  const body = orderBody({ items: [{ productId }] });
  for (const cookie of [buyer, other]) {
    assert.equal((await api(base, cartItem, { method: 'PUT', cookie })).status, 200);
  }
  const created = await postOrder(body, buyer);
  assert.equal(created.status, 201);
  const { order } = await created.json();
  assert.equal((await api(base, listing, { method: 'DELETE', cookie: buyer })).status, 403);
  assert.equal((await api(base, listing, { method: 'DELETE', cookie: admin })).status, 403);
  assert.equal((await api(base, listing, { method: 'DELETE', cookie: seller })).status, 204);
  assert.equal((await api(base, listing, { method: 'DELETE', cookie: seller })).status, 204);

  const catalog = await (await api(base, '/products?status=sold')).json();
  assert.equal(catalog.items.some((item) => item.id === productId), false);
  assert.equal((await api(base, '/products/' + productId)).status, 404);
  assert.equal((await api(base, listing, { method: 'PUT', cookie: seller })).status, 404);
  assert.equal((await api(base, cartItem, { method: 'PUT', cookie: other })).status, 404);
  assert.deepEqual((await (await api(base, '/cart', { cookie: other })).json()).items, []);
  assert.equal((await postOrder(body, other)).status, 404);

  const saved = await (await api(base, '/orders/' + order.id, { cookie: buyer })).json();
  assert.deepEqual(saved.order.items, order.items);
  const adminOrder = await (await api(base, '/admin/orders/' + order.id, { cookie: admin })).json();
  assert.deepEqual(adminOrder.items, order.items);
  const cancel = await api(base, '/orders/' + order.id + '/cancel', { method: 'PATCH', cookie: buyer });
  assert.equal(cancel.status, 200);
  assert.equal((await api(base, '/products/' + productId)).status, 404);
  const dashboard = await (await api(base, '/seller', { cookie: seller })).json();
  assert.equal(dashboard.products.some((item) => item.id === productId), false);
  assert.equal(dashboard.sales.find((sale) => sale.number === order.number).status, 'cancelled');
});
