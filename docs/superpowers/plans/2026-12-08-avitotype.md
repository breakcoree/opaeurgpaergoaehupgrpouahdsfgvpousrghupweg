# AvitoType: план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Собрать полный стек AvitoType: SPA на фронте, Express API, SQLite, Docker и CI как артефакты, отчёт DOCX, презентацию и речь.

**Architecture:** Express 5 отдаёт статику и REST API с одного origin, `node:sqlite` хранит товары, заказы и сообщения, фронтенд на обычных скриптах работает по хеш-маршрутам и держит корзину, избранное и тему в localStorage. Заказ создаётся транзакцией, цены считает сервер, продажа помечает вещи проданными.

**Tech Stack:** Node.js 22.5+ (проверка на 26), Express 5.3, `node:sqlite`, `node:test`, HTML, CSS, vanilla JS, Docker, GitHub Actions, python-docx, python-pptx, Mermaid.

**Spec:** `docs/design.md`

## Global Constraints

- Node.js >= 22.5, Express 5.3, встроенный `node:sqlite`, без ORM, TypeScript и сборщика.
- Фронтенд: обычные скрипты, пространство имён `AT`, хеш-маршруты, без ES-модулей и inline-скриптов.
- CSP без `unsafe-inline`: все стили и скрипты внешние файлы.
- Деньги в целых рублях, цены и доставку считает только сервер.
- Заказы и сообщения требуют заголовок `X-Client-Id` (UUID).
- Язык интерфейса и документов русский, символ `—` не используется.
- Три товара, замеры и дефекты демо, ремень на фото джинсов не входит в лот.
- Тёмная тема по умолчанию, светлая переключается, обе проверяются.
- Docker и GitHub Actions только артефакты, локального Docker нет, это честно указано.
- Отчёт свободной формы, DOCX плюс PPTX и речь, без ГОСТ.
- После каждой задачи коммит, рабочее дерево чистое.

## Review Focus

1. Двойной заказ одной уникальной вещи: ровно один 201 и один 409, вещь не уходит в минус. Тест в задаче 3.
2. Подмена цены или итога в запросе: сервер игнорирует цены клиента и считает по базе. Тест в задаче 3.
3. Отмена и повторный заказ: отмена возвращает вещь, вторая отмена даёт 409, повторный заказ проходит. Тест в задаче 4.
4. Чужой заказ по id: 404, данные не утекают. Тест в задаче 4.
5. Самовывоз без адреса: адрес необязателен, для курьера и ПВЗ обязателен. Тест в задаче 3.
6. Падение API и битый localStorage: экран ошибки с повтором, приложение не падает. Проверка в задаче 11.
7. Мобильные 360 px и клавиатура: нет горизонтального скролла, фокус виден, Escape закрывает меню. Проверка в задаче 11.
8. Рестарт сервера: заказы и статусы товаров переживают перезапуск. Тест в задаче 4.

---

### Task 1: Базовый репозиторий, сервер и healthcheck

**Files:**
- Create: `.gitignore`, `package.json`, `server/errors.js`, `server/db.js`, `server/app.js`, `server/index.js`, `test/api.test.js`
- Modify: none

**Interfaces:**
- Produces: `createApp({ dbPath, quiet }) -> { app, db }`, `openDb(dbPath) -> DatabaseSync`, `GET /api/health -> { status: 'ok', db: 'ok', uptime }`
- Produces: `ApiError(status, code, message, fields)` с полями `status`, `code`, `fields`.

- [ ] **Step 1: Сделать резервную копию и инициализировать git**

```powershell
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
Copy-Item -Recurse "C:\reborn-type-shi-main\laba3(avito)" "$env:TEMP\opencode\avitotype-original-$stamp"
cd "C:\reborn-type-shi-main\laba3(avito)"
git init
git add -A
git commit -m "chore: исходное состояние и дизайн-документ"
```

Если git не знает автора, задать локально `git config user.name "AvitoType Team"` и `git config user.email "team@avitotype.local"`.

- [ ] **Step 2: Создать `.gitignore`**

```gitignore
node_modules/
data/
backups/
.env
*.log
```

- [ ] **Step 3: Написать падающий тест healthcheck**

`test/api.test.js`:

```js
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
```

- [ ] **Step 4: Запустить тест и убедиться, что он падает**

Run: `npm test`
Expected: FAIL, модуль `../server/app` не найден.

- [ ] **Step 5: Создать `package.json` и установить Express**

```json
{
  "name": "avitotype",
  "version": "1.0.0",
  "private": true,
  "description": "Учебный проект: магазин архивного стритвира AvitoType",
  "engines": { "node": ">=22.5" },
  "scripts": {
    "start": "node server/index.js",
    "dev": "node --watch server/index.js",
    "test": "node --test",
    "reset": "node server/reset.js",
    "backup": "node server/backup.js"
  },
  "dependencies": {
    "express": "^5.3.0"
  }
}
```

Run: `npm install`
Expected: создан `package-lock.json`, Express установлен.

- [ ] **Step 6: Реализовать `ApiError`, подключение к базе и приложение**

`server/errors.js`:

```js
class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

module.exports = { ApiError };
```

`server/db.js`:

```js
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

function openDb(dbPath) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  return db;
}

module.exports = { openDb };
```

`server/app.js`: Express-приложение с `express.json({ limit: '16kb' })`, `app.disable('x-powered-by')`, маршрут `GET /api/health` с `db.prepare('SELECT 1 AS ok').get()`, обработчик ошибок `ApiError` и общий 500. Вернуть `{ app, db }`.

`server/index.js`: взять `PORT` и `DB_PATH` из env, создать приложение, слушать, закрывать базу по `SIGINT` и `SIGTERM`.

- [ ] **Step 7: Проверить тест и запуск**

Run: `npm test`
Expected: PASS, 1 тест.

Run: `npm start`
Expected: сервер на `http://localhost:3000`, `Invoke-WebRequest http://localhost:3000/api/health` отдаёт 200 и JSON.

- [ ] **Step 8: Коммит**

```bash
git add package.json package-lock.json .gitignore server test
git commit -m "feat: каркас Express и healthcheck"
```

---

### Task 2: Схема базы, сиды и API товаров

**Files:**
- Create: `server/schema.sql`, `server/seed.js`, `server/repo.js`, `server/validate.js`
- Modify: `server/db.js`, `server/app.js`, `test/api.test.js`

**Interfaces:**
- Produces: `createApp(...) -> { app, db, repo }`
- Produces: `repo.listProducts(filters) -> { items, total }`, `repo.getProduct(id) -> product|null`, `repo.resetDemoData()`, `repo.health() -> true`
- Produces: `validateProductQuery(query) -> { q, category, size, condition, status, sort }`
- Product JSON: `{ id, code, title, category, size, condition, price, status, drop, description, defects: string[], measurements: {label, value}[], image, alt }`

- [ ] **Step 1: Написать падающие тесты товаров**

Добавить в `test/api.test.js`:

```js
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
```

- [ ] **Step 2: Запустить и убедиться, что тесты падают**

Run: `npm test`
Expected: FAIL, маршрутов товаров нет.

- [ ] **Step 3: Написать `server/schema.sql`**

Таблицы `products`, `orders`, `order_items`, `messages` по разделу 10.1 дизайн-документа. Обязательно:

- `products.search_text TEXT NOT NULL` для поиска без регистра по кириллице.
- `CHECK (json_valid(defects))`, `CHECK (json_valid(measurements))`.
- `price >= 0`, `status IN ('available','sold')`, `category IN ('outerwear','shoes','bottoms')`, `condition IN ('A','B','C')`.
- `orders.number TEXT UNIQUE`, `status IN ('new','cancelled')`, `delivery IN ('courier','pvz','pickup')`.
- Внешние ключи `order_items` с `ON DELETE CASCADE` для заказа.
- Индексы `orders(client_id, created_at DESC)`, `products(status, sort_order)`, `products(category)`.

- [ ] **Step 4: Написать сиды**

`server/seed.js` с тремя товарами:

| id | code | title | category | size | condition | price | status |
|---|---|---|---|---|---|---|---|
| at-001 | AT-001 | Дафлкот на меху | outerwear | M | B | 7000 | available |
| at-002 | AT-002 | Ботинки на молнии | shoes | 43 | B | 5000 | available |
| at-003 | AT-003 | Джинсы bootcut | bottoms | 32 | C | 3000 | sold |

Замеры и дефекты демо, восстановлены по фото. В описании джинсов написать, что ремень на фото не продаётся. `search_text` собирается как `(title + ' ' + description).toLocaleLowerCase('ru')`.

- [ ] **Step 5: Реализовать `db.js` и `repo.js`**

`db.js`: после `openDb` выполнить `schema.sql`, затем `seedIfEmpty(db)`.

`repo.js`:

```js
function createRepo(db) {
  return {
    listProducts(filters) {},
    getProduct(id) {},
    resetDemoData() {},
    health() {},
  };
}

module.exports = { createRepo };
```

`listProducts` собирает WHERE из `q`, `category`, `size`, `condition`, `status`, сортирует (`sort_order ASC`, `price ASC`, `price DESC`), считает общий `total` и маппит строки: JSON-поля парсит, `drop_name` отдаёт как `drop`.

- [ ] **Step 6: Реализовать валидацию запроса и маршруты**

`validateProductQuery`: `q` до 80 символов, `category`, `condition`, `status`, `sort` по спискам, `size` до 10. Неизвестные значения дают `ApiError(400, 'VALIDATION_ERROR', 'Проверьте фильтры', fields)`.

В `app.js` добавить `GET /api/products` и `GET /api/products/:id`, отдавать `{ items, total }` и `{ product }`.

- [ ] **Step 7: Прогнать тесты**

Run: `npm test`
Expected: все тесты PASS.

- [ ] **Step 8: Коммит**

```bash
git add server test
git commit -m "feat: схема SQLite, сиды и API товаров"
```

---

### Task 3: Создание заказа в транзакции

**Files:**
- Modify: `server/repo.js`, `server/validate.js`, `server/app.js`, `test/api.test.js`

**Interfaces:**
- Produces: `validateOrder(body) -> { items, customer, delivery }`
- Produces: `shippingFor(subtotal, delivery) -> 0|300|500`
- Produces: `repo.createOrder({ clientId, items, customer, delivery }) -> order`
- Order JSON: `{ id, number, createdAt, status, items, customer, delivery, subtotal, shipping, total }`
- Error codes: `PRODUCT_SOLD` 409, `VALIDATION_ERROR` 400.

- [ ] **Step 1: Написать падающие тесты заказа**

```js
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
    headers: { 'Content-Type': 'application/json', 'X-Client-Id': clientId },
    body: JSON.stringify(body),
  });
}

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

  const badEmail = await postOrder(orderBody({
    customer: { ...orderBody().customer, email: 'nope' },
  }));
  assert.equal(badEmail.status, 400);
  assert.ok((await badEmail.json()).error.fields.email);
});

test('самовывоз не требует адреса, курьер требует', async () => {
  const pickup = await postOrder(orderBody({
    customer: { ...orderBody().customer, address: '' },
    delivery: 'pickup',
  }));
  assert.equal(pickup.status, 201);
  assert.equal((await pickup.json()).order.shipping, 0);

  const courier = await postOrder(orderBody({
    customer: { ...orderBody().customer, address: '' },
    delivery: 'courier',
  }));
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
```

Добавить `beforeEach(() => { bundle.repo.resetDemoData(); })` в тестовый файл.

- [ ] **Step 2: Запустить и убедиться, что тесты падают**

Run: `npm test`
Expected: FAIL, `POST /api/orders` отсутствует.

- [ ] **Step 3: Реализовать валидацию заказа**

`validateOrder` проверяет: 1-10 уникальных `productId`, имя 2-60, телефон 10-15 цифр и нормализация в `+7XXXXXXXXXX`, email, город 2-60, адрес 5-160 для `courier` и `pvz`, комментарий до 500, `delivery` из списка. Ошибки собираются в `fields`.

- [ ] **Step 4: Реализовать `shippingFor` и `repo.createOrder`**

`shippingFor`: `pickup` 0, `pvz` 300, `courier` 500, `courier` бесплатно при `subtotal >= 10000`.

`createOrder`:

1. `BEGIN IMMEDIATE`.
2. Загрузить каждую вещь, проверить существование и `status = 'available'`, иначе `PRODUCT_SOLD`.
3. Посчитать `subtotal`, `shipping`, `total` из цен базы.
4. `UPDATE products SET status = 'sold' WHERE id = ? AND status = 'available'`, проверить `changes === 1`.
5. `INSERT INTO orders` с `number = NULL`, получить `lastInsertRowid`.
6. Обновить `number = 'AT-' + YYYYMMDD + '-' + id.padStart(4, '0')`.
7. Вставить снимки в `order_items`.
8. `COMMIT`, вернуть `getOrder`.
9. При ошибке `ROLLBACK` и проброс.

- [ ] **Step 5: Подключить маршрут**

`POST /api/orders`: проверить `X-Client-Id`, валидировать, вызвать `repo.createOrder`, ответить 201.

- [ ] **Step 6: Прогнать тесты**

Run: `npm test`
Expected: все тесты PASS.

- [ ] **Step 7: Коммит**

```bash
git add server test
git commit -m "feat: создание заказа с транзакцией и серверными ценами"
```

---

### Task 4: Чтение, отмена, сообщения и защита API

**Files:**
- Modify: `server/repo.js`, `server/validate.js`, `server/app.js`, `test/api.test.js`
- Create: `server/reset.js`, `server/backup.js`

**Interfaces:**
- Produces: `repo.listOrders(clientId) -> order[]`, `repo.getOrder(clientId, id) -> order|null`, `repo.cancelOrder(clientId, id) -> order`, `repo.createMessage({ clientId, name, email, text }) -> message`
- Produces: `validateMessage(body) -> { name, email, text }`, `getClientId(req) -> string`
- Error codes: `ORDER_NOT_CANCELLABLE` 409, `NOT_FOUND` 404.

- [ ] **Step 1: Написать падающие тесты**

```js
test('заказы видны только своему клиенту', async () => {
  const created = await (await postOrder(orderBody())).json();
  const own = await (await fetch(`${base}/api/orders`, {
    headers: { 'X-Client-Id': CLIENT },
  })).json();
  assert.equal(own.items.length, 1);
  assert.equal(own.items[0].id, created.order.id);

  const other = await (await fetch(`${base}/api/orders`, {
    headers: { 'X-Client-Id': '22222222-2222-4222-8222-222222222222' },
  })).json();
  assert.equal(other.items.length, 0);

  const foreign = await fetch(`${base}/api/orders/${created.order.id}`, {
    headers: { 'X-Client-Id': '22222222-2222-4222-8222-222222222222' },
  });
  assert.equal(foreign.status, 404);
});

test('отмена возвращает вещь и повторная отмена даёт 409', async () => {
  const { order } = await (await postOrder(orderBody({ items: [{ productId: 'at-001' }] }))).json();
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
    headers: { 'Content-Type': 'application/json', 'X-Client-Id': CLIENT },
    body: JSON.stringify({ name: 'Иван', email: 'ivan@example.com', text: 'Хочу спросить про дафлкот' }),
  });
  assert.equal(res.status, 201);
  const { message } = await res.json();
  assert.ok(message.id);
  assert.ok(message.createdAt);

  const short = await fetch(`${base}/api/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Client-Id': CLIENT },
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
  const first = createApp({ dbPath, quiet: true });
  const firstServer = first.app.listen(0);
  await new Promise((resolve) => firstServer.once('listening', resolve));
  const firstBase = `http://127.0.0.1:${firstServer.address().port}`;
  const res = await fetch(`${firstBase}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Client-Id': CLIENT },
    body: JSON.stringify(orderBody({ items: [{ productId: 'at-001' }] })),
  });
  const { order } = await res.json();
  await new Promise((resolve) => firstServer.close(resolve));
  first.db.close();

  const second = createApp({ dbPath, quiet: true });
  const secondServer = second.app.listen(0);
  await new Promise((resolve) => secondServer.once('listening', resolve));
  const secondBase = `http://127.0.0.1:${secondServer.address().port}`;
  const restored = await fetch(`${secondBase}/api/orders/${order.id}`, {
    headers: { 'X-Client-Id': CLIENT },
  });
  assert.equal(restored.status, 200);
  assert.equal((await restored.json()).order.number, order.number);
  await new Promise((resolve) => secondServer.close(resolve));
  second.db.close();
});
```

- [ ] **Step 2: Запустить и убедиться, что тесты падают**

Run: `npm test`
Expected: FAIL на отсутствующих маршрутах и методах repo.

- [ ] **Step 3: Реализовать чтение и отмену**

`listOrders`: `SELECT * FROM orders WHERE client_id = ? ORDER BY created_at DESC, id DESC`, затем позиции для каждого заказа, маппинг в общий `mapOrder`.

`getOrder(clientId, id)`: заказ по `id` и `client_id`, иначе `null`.

`cancelOrder`: транзакция, заказ по `id` и `client_id`, 404 если нет, 409 если статус не `new`, обновить статус, вернуть товары в `available`, коммит.

- [ ] **Step 4: Реализовать сообщения и защиту**

`POST /api/messages`: клиентский id, валидация, вставка, 201 `{ message }`.

Заголовки на все ответы: CSP `default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`.

Ошибки: `ApiError` в JSON, неизвестные ошибки в 500 без деталей, `/api/*` 404 в JSON.

- [ ] **Step 5: Добавить скрипты сброса и бэкапа**

`server/reset.js`: открыть базу, `repo.resetDemoData()`, закрыть, напечатать результат.

`server/backup.js`: открыть базу, `mkdir backups`, выполнить `VACUUM INTO ?` с именем `avitotype-YYYYMMDD-HHmmss.db`, закрыть.

- [ ] **Step 6: Прогнать тесты**

Run: `npm test`
Expected: все тесты PASS, включая рестарт.

- [ ] **Step 7: Коммит**

```bash
git add server test
git commit -m "feat: история заказов, отмена, сообщения и защита API"
```

---

### Task 5: Ассеты, шрифты, HTML-каркас и CSS

**Files:**
- Create: `public/index.html`, `public/css/fonts.css`, `public/css/base.css`, `public/css/layout.css`, `public/css/components.css`, `public/css/screens.css`, `public/js/theme-boot.js`, `public/assets/img/jacket.jpg`, `boots.jpg`, `jeans.jpg`, `public/assets/fonts/*`, `public/assets/favicon.svg`
- Modify: `server/app.js` (раздача статики)

**Interfaces:**
- Produces: DOM `#app`, `#site-nav`, `#menu-toggle`, `#theme-toggle`, `#fav-count`, `#cart-count`, `#toasts`, `#skip-link`
- Produces: CSS-токены `--bg`, `--panel`, `--line`, `--text`, `--muted`, `--accent`, `--accent-text`, `--on-accent`, `--focus`, `--danger`, `--ok`
- Produces: `html[data-theme="dark|light"]`, шрифты Unbounded и Golos Text локально.

- [ ] **Step 1: Обрезать водяные знаки и подготовить фото**

Python + Pillow: обрезать правый и нижний край так, чтобы знака Авито не было, сохранить JPEG качеством 85 в `public/assets/img/`. Оригиналы в корне не трогать. Записать итоговые ширины и высоты, они пойдут в `width` и `height` у `<img>`.

- [ ] **Step 2: Скачать шрифты и лицензии**

Скрипт: запросить Google Fonts CSS с User-Agent Chrome, взять блоки `cyrillic` и `latin` для Unbounded 700/900 и Golos Text 400/500/700, скачать woff2 в `public/assets/fonts/`, сгенерировать `fonts.css` с `@font-face` и `unicode-range`, скачать `OFL.txt` для обоих семейств.

Проверка: в `public/assets/fonts/` лежат woff2 и лицензии, в `fonts.css` нет ссылок на googleapis.

- [ ] **Step 3: Написать `index.html`**

Семантика: `header`, `nav`, `main#app`, `footer`, `#toasts`, skip-link. В шапке логотип, ссылки, кнопки избранного и корзины со счётчиками, переключатель темы, кнопка меню. В подвале ссылки «Заказы», «Для продавца», «Контакты» и пометка «учебный демо-проект». SVG-спрайт иконок в конце `body`. Подключить `theme-boot.js` в `head` синхронно, стили в `head`, остальные скрипты в конце. Никаких inline-стилей и обработчиков.

- [ ] **Step 4: Написать CSS**

`base.css`: переменные двух тем, сброс, типографика, `:focus-visible`, `prefers-reduced-motion`, `color-scheme`.

`layout.css`: контейнер 1180 px, шапка, навигация, мобильное меню, подвал, сетки, брейкпоинты 980/760/520.

`components.css`: кнопки (solid, outline, ghost, danger), поля, чипы фильтров, карточка товара, теги состояния, штамп «ПРОДАНО», тост, скелетон, пустое состояние, таблица замеров.

`components.css`: радиус 2-4 px, без пилюль, без свечения и градиентов, тень только у липкой панели итога.

`screens.css`: главная, каталог, товар, корзина, оформление, успех, заказы, о проекте, контакты, продавец, 404.

`fonts.css`: локальные шрифты.

- [ ] **Step 5: Подключить статику и проверить каркас**

В `app.js` добавить `app.use(express.static(path.join(__dirname, '..', 'public')))` после API-маршрутов.

Run: `npm start`
Expected: `http://localhost:3000` отдаёт каркас, шапка и подвал на месте, тёмная тема, на 360 px нет горизонтального скролла.

- [ ] **Step 6: Коммит**

```bash
git add public server/app.js
git commit -m "feat: каркас интерфейса, шрифты и ассеты"
```

---

### Task 6: JS-основа, роутер и главная

**Files:**
- Create: `public/js/utils.js`, `public/js/api.js`, `public/js/store.js`, `public/js/ui.js`, `public/js/views/common.js`, `public/js/views/home.js`, `public/js/app.js`
- Modify: `public/index.html`

**Interfaces:**
- Produces: `AT.utils.escapeHtml`, `formatPrice`, `formatDate`, `plural`, `debounce`, `icon`
- Produces: `AT.api.getProducts(params)`, `getProduct(id)`, `createOrder(payload)`, `getOrders()`, `getOrder(id)`, `cancelOrder(id)`, `sendMessage(payload)`
- Produces: `AT.store.cart`, `AT.store.favorites`, `AT.store.theme`, `AT.store.clientId`
- Produces: `AT.ui.toast`, `updateCounts`, `setActiveNav`, `afterRender`, `focusHeading`
- Produces: `AT.views.home()` возвращает `{ title, html, mount? }`
- Produces: `AT.app.render()`, `AT.app.refresh()`.

- [ ] **Step 1: Реализовать `utils.js`**

Экранирование HTML, `Intl.NumberFormat('ru-RU')` для цен с `₽`, даты, склонения, debounce, иконки из спрайта. Телефон и email проверяются теми же правилами, что на сервере.

- [ ] **Step 2: Реализовать `api.js`**

`request(path, { method, body })`: заголовок `X-Client-Id`, JSON, таймаут 10 секунд через `AbortController`. При `!res.ok` бросить `ApiError` с `status`, `code`, `fields`. Сетевую ошибку превратить в `ApiError(0, 'NETWORK_ERROR', 'Сервер не отвечает. Попробуйте ещё раз.')`.

- [ ] **Step 3: Реализовать `store.js`**

Клиентский UUID в `at.client.v1`, корзина в `at.cart.v1` как снимки, избранное в `at.favorites.v1`, тема в `at.theme`. Все чтения и записи через try/catch, битый JSON удаляется. После изменений dispatch `at:store`.

- [ ] **Step 4: Реализовать `ui.js`**

Счётчики в шапке, активная ссылка, мобильное меню с Escape и кликом вне, переключатель темы с сохранением, тосты с `aria-live`, фокус на `h1` после рендера.

- [ ] **Step 5: Реализовать общие виды и главную**

`views/common.js`: `loading`, `error`, `notFound`, `empty`, `productCard`, расшифровка состояния, тег статуса.

`views/home.js`: запрос `GET /api/products?sort=new`, герой из первой вещи, лента из трёх карточек, блок правил состояния и доставки, ссылка на продавца. Кнопки «В корзину» и сердечки на карточках.

- [ ] **Step 6: Реализовать роутер и глобальные действия**

`app.js`: таблица маршрутов из дизайна, токен против гонок, скелетон, ошибка с повтором, `document.title`, фокус. Глобальная делегация: `add-cart`, `toggle-fav`, `retry`. Обработчики формы пока не нужны.

- [ ] **Step 7: Проверить вертикальный срез**

Run: `npm start`
Проверить: главная грузит товары с API, три карточки, добавление в корзину меняет счётчик и даёт тост, избранное сохраняется после перезагрузки, тема и меню работают, консоль чистая. Скриншот 1440 и 360.

- [ ] **Step 8: Коммит**

```bash
git add public
git commit -m "feat: роутер, стор, API-клиент и главная"
```

---

### Task 7: Каталог и карточка вещи

**Files:**
- Create: `public/js/views/catalog.js`, `public/js/views/product.js`
- Modify: `public/js/app.js`, `public/index.html`

**Interfaces:**
- Produces: `AT.views.catalog() -> { title, html, mount }`, состояние фильтров живёт в модуле и переживает переход на товар и назад.
- Produces: `AT.views.product(id) -> { title, html }`, 404 через `ApiError(404)`.
- Produces: `AT.cache.products` для обработчика `add-cart`.

- [ ] **Step 1: Реализовать каталог**

Оболочка с поиском, чипами категории, размера, состояния и наличия, сортировкой и сбросом. Начальная загрузка до рендера, при смене фильтров обновляется только блок результатов: скелетон, потом карточки или пустое состояние или ошибка с повтором. Счётчик `aria-live`.

- [ ] **Step 2: Реализовать карточку вещи**

Запрос `GET /api/products/:id`, фото с скелетоном и `fetchpriority="high"`, номер, цена, статус, размер, состояние с расшифровкой, описание, дефекты, таблица замеров. Кнопка «В корзину» блокируется для проданной, сердечко переключается. Ссылка назад в каталог.

- [ ] **Step 3: Подключить маршруты и кэш**

Добавить `product` и `catalog` в роутер, обновлять `AT.cache.products` при рендере карточек и карточки вещи.

- [ ] **Step 4: Проверить**

Run: `npm start`
Проверить: поиск «дафлкот» даёт одну вещь, фильтр «Обувь» одну, сброс три, пустой поиск даёт пустое состояние, сортировка меняет порядок. Карточка проданных джинсов показывает «ПРОДАНО» и не даёт добавить. Несуществующий id даёт 404. Консоль чистая.

- [ ] **Step 5: Коммит**

```bash
git add public
git commit -m "feat: каталог с серверными фильтрами и карточка вещи"
```

---

### Task 8: Избранное и корзина

**Files:**
- Create: `public/js/views/favorites.js`, `public/js/views/cart.js`
- Modify: `public/js/app.js`, `public/index.html`

**Interfaces:**
- Produces: `AT.views.favorites()`, `AT.views.cart()`
- Produces: действия `remove-cart`, `toggle-fav` на экране избранного.

- [ ] **Step 1: Реализовать избранное**

Загрузить товары, отфильтровать по `AT.store.favorites`. Пустое состояние с ссылкой в каталог. Кнопка «Убрать» удаляет карточку и обновляет счётчик, если карточек не осталось, показать пустое состояние.

- [ ] **Step 2: Реализовать корзину**

Снимки из стора, миниатюра, название, номер, размер, состояние, цена, кнопка удаления. Сумма товаров и подпись «Доставка рассчитывается при оформлении», без финального итога. Кнопка «Оформить заказ» ведёт на `#/checkout`. Пустое состояние.

- [ ] **Step 3: Подключить маршруты и действия**

Удаление перерисовывает корзину, счётчик в шапке обновляется. На избранном удаление не перезагружает страницу.

- [ ] **Step 4: Проверить**

Run: `npm start`
Проверить: добавить две вещи, корзина показывает сумму 12 000 ₽, удаление пересчитывает, пустая корзина даёт пустое состояние. Избранное переживает перезагрузку, удаление работает. Счётчики совпадают.

- [ ] **Step 5: Коммит**

```bash
git add public
git commit -m "feat: избранное и корзина"
```

---

### Task 9: Оформление, успех и история заказов

**Files:**
- Create: `public/js/views/checkout.js`, `public/js/views/success.js`, `public/js/views/orders.js`
- Modify: `public/js/app.js`, `public/index.html`

**Interfaces:**
- Produces: `AT.views.checkout()`, `AT.views.success(orderId)`, `AT.views.orders()`
- Produces: клиентская валидация `AT.validateCheckout(data) -> { errors, value }`
- Produces: обработчики форм `data-form="checkout"` и действий `cancel-order`.

- [ ] **Step 1: Реализовать оформление**

Форма с именем, телефоном, email, городом, способом доставки, адресом, комментарием и согласием. Сводка справа: товары, подытог, доставка, итог. Смена способа доставки пересчитывает доставку и скрывает адрес для самовывоза. Ошибки у полей с `aria-invalid` и `aria-describedby`. Кнопка отправки блокируется на время запроса.

- [ ] **Step 2: Реализовать клиентскую валидацию**

Те же правила, что на сервере. При ошибке сервера поля подсвечиваются по `fields`, при 409 показывается сообщение «Вещь уже продана» и ссылка в корзину, при сети показывается тост и кнопка снова активна.

- [ ] **Step 3: Реализовать успех**

После 201 очистить корзину и перейти на `#/success/<id>`. Экран грузит заказ по id, показывает номер, дату, статус, состав, доставку, итог, ссылки «Мои заказы» и «В каталог». Если заказ не найден, 404.

- [ ] **Step 4: Реализовать заказы**

Список по `GET /api/orders`, карточки с номером, датой, составом, суммой и статусом. Для нового заказа кнопка «Отменить заказ», подтверждение через `confirm`, PATCH, перерисовка и тост. Пустое состояние и ошибка с повтором.

- [ ] **Step 5: Проверить полный путь**

Run: `npm start`
Проверить: каталог, добавить две вещи, корзина 12 000 ₽, оформление, пустые поля дают ошибки, самовывоз скрывает адрес, успешный заказ даёт номер, корзина пуста, история показывает заказ, отмена возвращает вещи в каталог. Проверить 409: в двух вкладках добавить одну вещь, заказать в первой, во второй попробовать оформить.

- [ ] **Step 6: Коммит**

```bash
git add public
git commit -m "feat: оформление заказа, успех и история"
```

---

### Task 10: Статические экраны, продавец и 404

**Files:**
- Create: `public/js/views/pages.js`
- Modify: `public/js/app.js`, `public/index.html`

**Interfaces:**
- Produces: `AT.views.about()`, `AT.views.contacts()`, `AT.views.seller()`, обработчик `data-form="contacts"` и `data-form="seller"`.

- [ ] **Step 1: Реализовать «О проекте»**

Текст о складе, таблица состояний A/B/C, правила доставки, демо-пометка. Без выдуманных цифр и отзывов.

- [ ] **Step 2: Реализовать контакты**

Форма имя, email, сообщение с валидацией. Отправка `POST /api/messages`, панель успеха, сброс формы. Демо-почта текстом, без соцсетей.

- [ ] **Step 3: Реализовать калькулятор продавца**

Загрузить товары, выбрать вещь, ввести «было» и «осталось», посчитать «ушло» и «выручку». Ошибки: не целое, отрицательное, осталось больше было. Результат в `aria-live`, анимация отключается при reduced motion.

- [ ] **Step 4: Проверить навигацию**

Run: `npm start`
Проверить все 12 маршрутов, активную ссылку, 404, футер, калькулятор с ошибкой и результатом, контакты с ошибками и успехом. Никаких мёртвых ссылок.

- [ ] **Step 5: Коммит**

```bash
git add public
git commit -m "feat: о проекте, контакты, калькулятор и 404"
```

---

### Task 11: Доступность, адаптив, темы и состояния

**Files:**
- Modify: `public/css/*.css`, `public/js/*.js`, `public/js/views/*.js`
- Create: `docs/verification.md`

**Interfaces:**
- Produces: исправленный UI и журнал проверок.

- [ ] **Step 1: Проверить клавиатуру**

Tab по всем экранам, Enter и Space на кнопках, Escape в меню, видимый фокус, skip-link. Записать проблемы и исправить.

- [ ] **Step 2: Проверить адаптив**

360, 390, 768, 1024, 1440. Нет горизонтального скролла (`document.documentElement.scrollWidth <= window.innerWidth`), текст не вылезает, тап-цели не меньше 44 px, меню удобное.

- [ ] **Step 3: Проверить темы и контраст**

Скрипт контраста по токенам, обе темы, все состояния (ошибка, успех, disabled). Исправить, если что-то ниже 4.5:1 для обычного текста.

- [ ] **Step 4: Проверить состояния**

Падение API: остановить сервер, открыть каталог, увидеть ошибку с повтором, запустить сервер, нажать повтор. Битый localStorage: вписать мусор в `at.cart.v1` и `at.client.v1`, перезагрузить, приложение не падает и восстанавливает id.

- [ ] **Step 5: Записать журнал**

`docs/verification.md`: дата, браузер, разрешения, что проверено, что исправлено, консоль без ошибок.

- [ ] **Step 6: Коммит**

```bash
git add public docs/verification.md
git commit -m "fix: доступность, адаптив и состояния"
```

---

### Task 12: Docker, CI, Nginx и README

**Files:**
- Create: `Dockerfile`, `.dockerignore`, `docker-compose.yml`, `deploy/nginx.conf.example`, `deploy/README.md`, `.github/workflows/ci.yml`, `README.md`, `.env.example`

**Interfaces:**
- Produces: `docker compose up` конфигурацию, healthcheck, volume `/data`, CI на Node 24.

- [ ] **Step 1: Написать Dockerfile**

`node:24-alpine`, `npm ci --omit=dev`, копирование `server` и `public`, пользователь `node`, `DB_PATH=/data/avitotype.db`, volume `/data`, healthcheck `wget -qO- http://127.0.0.1:3000/api/health`.

- [ ] **Step 2: Написать compose и Nginx**

Compose: сервис `app`, порт 3000, volume `./data:/data`, env, restart. Nginx: reverse proxy на 3000, gzip, `client_max_body_size 20k`, заголовки, закомментированный TLS.

- [ ] **Step 3: Написать CI**

GitHub Actions: `actions/checkout`, `actions/setup-node` с Node 24, `npm ci`, `npm test`.

- [ ] **Step 4: Написать README и deploy/README**

README: что это, стек, роли, быстрый старт, скрипты, структура, API кратко, демо-данные, отчёт и презентация. Deploy README: локально, Docker, VPS, Nginx, бэкап, восстановление, сброс, логи, обновление. Честно указать, что Docker локально не проверялся.

- [ ] **Step 5: Проверить статически**

Run: `node --check` для всех файлов `server/*.js`, `npm ci`, `npm test`.
Проверить: `.github/workflows/ci.yml` парсится как YAML, `Dockerfile` и compose без синтаксических ошибок по глазам, healthcheck указывает на существующий маршрут.

- [ ] **Step 6: Коммит**

```bash
git add Dockerfile .dockerignore docker-compose.yml deploy .github README.md .env.example
git commit -m "chore: Docker, CI, Nginx и документация запуска"
```

---

### Task 13: Диаграммы и скриншоты

**Files:**
- Create: `docs/diagrams/*.mmd`, `docs/diagrams/render.py`, `docs/diagrams/*.png`, `docs/screenshots/*.png`
- Modify: none

**Interfaces:**
- Produces: 8 диаграмм PNG и набор скриншотов для отчёта.

- [ ] **Step 1: Написать исходники Mermaid**

`usecase.mmd`, `architecture.mmd`, `er.mmd`, `sequence-order.mmd`, `state-order.mmd`, `user-flow.mmd`, `sitemap.mmd`, `deploy.mmd`. Подписи на русском, без `—`.

- [ ] **Step 2: Написать рендер и получить PNG**

`render.py`: pako + base64, `https://mermaid.ink/img/pako:...?type=png&bgColor=FFFFFF&width=1600`, таймаут 90 секунд, кэш по имени файла. Проверить, что текст на русском читается.

- [ ] **Step 3: Подготовить демо-состояние**

`npm run reset`, запустить сервер. Для скриншотов заказов создать один заказ через интерфейс, для пустых состояний использовать фильтры и пустую корзину.

- [ ] **Step 4: Снять скриншоты**

Перед первым вызовом браузера загрузить навык `browser`. Снять 1440×900 и 390×844: главная (тёмная и светлая), каталог, пустой каталог, товар в наличии, товар продан, избранное, корзина, оформление с ошибками, успех, заказы, продавец с результатом, контакты с успехом, 404. Сохранить в `docs/screenshots/` с понятными именами.

- [ ] **Step 5: Проверить файлы**

Каждый PNG существует и больше 20 КБ, диаграммы читаемы, на скриншотах нет обрезанных элементов и горизонтального скролла.

- [ ] **Step 6: Коммит**

```bash
git add docs/diagrams docs/screenshots
git commit -m "docs: диаграммы и скриншоты"
```

---

### Task 14: Отчёт DOCX, презентация и речь

**Files:**
- Create: `docs/report/build_docx.py`, `docs/report/build_pptx.py`, `docs/report/речь.md`, `docs/report/AvitoType_отчёт.docx`, `docs/report/AvitoType_презентация.pptx`
- Modify: none

**Interfaces:**
- Produces: готовый DOCX и PPTX, речь на 3-5 минут и список вопросов.

- [ ] **Step 1: Написать генератор DOCX**

python-docx: A4, поля, титульный лист с плейсхолдерами, TOC-поле с обновлением при открытии, нумерация страниц, заголовки Arial, текст Times New Roman 12, интервал 1.4. Разделы: введение, анализ, команда и роли, требования, сценарии, архитектура, API, БД, безопасность, деплой, макет, реализация, тестирование, заключение, источники, приложение. Вставить диаграммы и скриншоты с подписями «Рисунок N», таблицы требований, API и тест-кейсов с фактическим результатом.

- [ ] **Step 2: Сгенерировать и проверить DOCX**

Run: `python docs/report/build_docx.py`
Проверить: файл открывается python-docx, есть TOC-поле, все картинки на месте, количество разделов совпадает, нет пустых страниц. Если есть LibreOffice, конвертировать в PDF и проверить количество страниц; если нет, честно указать, что PDF не проверялся.

- [ ] **Step 3: Написать генератор PPTX**

python-pptx: 10-12 слайдов 16:9, тёмный акцент, крупные заголовки, схемы и скриншоты. Слайды: титул, проблема, продукт, команда и роли, архитектура, API и БД, экраны, демо-путь, тесты и безопасность, деплой, итоги, вопросы.

- [ ] **Step 4: Сгенерировать и проверить PPTX**

Run: `python docs/report/build_pptx.py`
Проверить: 10-12 слайдов, тексты не вылезают, картинки не растянуты, титул с плейсхолдерами.

- [ ] **Step 5: Написать речь**

`docs/report/речь.md`: речь на 3-5 минут по слайдам, плюс 10 вероятных вопросов с короткими ответами (почему SQLite, где транзакция, почему цены на сервере, что с безопасностью, что дальше).

- [ ] **Step 6: Коммит**

```bash
git add docs/report
git commit -m "docs: отчёт, презентация и речь"
```

---

### Task 15: Финальная проверка и сдача

**Files:**
- Create: `docs/verification.md` (дополнить)
- Modify: всё, если найдены дефекты

**Interfaces:**
- Produces: доказательства проверки и чистый демо-стенд.

- [ ] **Step 1: Прогнать автоматические проверки**

Run: `npm ci`
Run: `npm test`
Expected: все тесты PASS.

Run: `npm start`
Run: `Invoke-WebRequest http://localhost:3000/api/health`
Expected: 200, `{status:'ok', db:'ok'}`.

- [ ] **Step 2: Пройти полный сценарий в браузере**

Каталог, фильтр, карточка, избранное, корзина, оформление с ошибками, успешный заказ, история, отмена, калькулятор, контакты, тема, меню, 404. Записать каждый шаг и результат в `docs/verification.md`.

- [ ] **Step 3: Проверить безопасность и целостность**

Подмена цены через `Invoke-RestMethod` или браузер: итог не меняется. Повторный заказ проданной вещи: 409. Чужой заказ: 404. Рестарт сервера: заказ на месте. `npm run reset`: демо вернулось.

- [ ] **Step 4: Проверить адаптив и доступность**

360 и 1440, обе темы, клавиатура, Escape, фокус, контраст, reduced motion. Консоль без ошибок. Записать.

- [ ] **Step 5: Проверить артефакты**

DOCX и PPTX открываются библиотеками, диаграммы и скриншоты на месте, README и deploy/README полные, Docker и CI честно помечены как непроверенные локально.

- [ ] **Step 6: Прогнать Delivery Gate antislop**

Проверить блоки 1-4 по чек-листу antislop: hard gate, purpose gate, liveliness, craftsmanship. Для каждого пункта записать PASS или FAIL с доказательством (команда, скриншот, клик). FAIL не сдавать, сначала исправить.

- [ ] **Step 7: Сбросить демо и остановить сервер**

Run: `npm run reset`
Остановить сервер, убедиться, что `data/` и `backups/` в gitignore, рабочее дерево чистое.

- [ ] **Step 8: Финальный коммит**

```bash
git add docs/verification.md
git commit -m "test: финальная проверка проекта"
```

---

## Self-Review

**Покрытие требований:** FR-01…FR-30 закрыты задачами 5-14: маршруты и состояния в 6-11, API и данные в 2-4, деплой в 12, документация в 13-14, проверка в 15.

**Типы и имена:** `createApp` возвращает `{ app, db, repo }` начиная с задачи 2, тесты задачи 1 используют только `{ app, db }`; `repo` добавляется без изменения сигнатуры `app`. Поля продукта и заказа совпадают в API, фронте и отчёте.

**Review Focus:** двойной заказ и подмена цены в задаче 3, отмена и чужой заказ в задаче 4, падение API и битый localStorage в задаче 11, мобильный и клавиатура в задаче 11, рестарт в задаче 4.

**Пропорция:** план описывает решения и проверки, а не тела всех функций. CSS и тексты остаются за исполнителем в рамках дизайн-документа.
