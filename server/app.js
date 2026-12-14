const express = require('express');
const path = require('node:path');
const { openDb, initDb } = require('./db');
const { createRepo } = require('./repo');
const { validateProductQuery, validateOrder, validateMessage } = require('./validate');
const { ApiError } = require('./errors');
const { createAuth } = require('./auth');
const { createMarketplace } = require('./marketplace');

const CLIENT_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const CSP = [
  "default-src 'self'",
  "img-src 'self' data:",
  "style-src 'self'",
  "script-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

function getClientId(req) {
  const value = req.get('x-client-id') || '';
  if (!CLIENT_ID_RE.test(value)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Нужен клиентский id', {
      clientId: 'Некорректный клиентский id',
    });
  }
  return value;
}

function createApp({ dbPath, quiet = false } = {}) {
  const db = initDb(openDb(dbPath));
  const repo = createRepo(db);
  const auth = createAuth(db);
  const market = createMarketplace(db);
  const app = express();

  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('Content-Security-Policy', CSP);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  if (!quiet) {
    app.use((req, res, next) => {
      const start = Date.now();
      res.on('finish', () => {
        if (req.path !== '/api/health') {
          console.log(
            `${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`,
          );
        }
      });
      next();
    });
  }

  app.use('/api/seller/products', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    auth.requireRole(req, 'seller');
    next();
  }, express.json({ limit: '4210kb' }));
  app.use(express.json({ limit: '16kb' }));
  app.use(['/api/auth', '/api/cart', '/api/orders', '/api/seller', '/api/admin'], (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // Limit password hashing per address within each fixed window.
  const attempts = new Map();
  let nextWindow = Date.now() + 15 * 60 * 1000;
  function limitAuth(req, res, next) {
    const now = Date.now();
    if (now >= nextWindow) {
      attempts.clear();
      nextWindow = now + 15 * 60 * 1000;
    }
    const count = attempts.get(req.ip) || 0;
    if (count >= 30 || (!attempts.has(req.ip) && attempts.size >= 10000)) {
      res.setHeader('Retry-After', String(Math.ceil((nextWindow - now) / 1000)));
      throw new ApiError(429, 'TOO_MANY_ATTEMPTS', 'Слишком много попыток. Попробуйте позже');
    }
    attempts.set(req.ip, count + 1);
    next();
  }

  app.post('/api/auth/register', limitAuth, async (req, res) => {
    if (req.body?.role !== undefined && req.body.role !== 'buyer') {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Регистрация доступна только покупателям');
    }
    const user = await auth.createUser(req.body, 'buyer');
    auth.startSession(req, res, user);
    res.status(201).json({ user });
  });

  app.post('/api/auth/login', limitAuth, async (req, res) => {
    const user = await auth.login(req);
    auth.startSession(req, res, user);
    res.json({ user });
  });

  app.get('/api/auth/me', (req, res) => {
    res.json({ user: auth.userFor(req) });
  });

  app.post('/api/auth/logout', (req, res) => {
    auth.endSession(req, res);
    res.status(204).end();
  });

  app.get('/api/cart', (req, res) => {
    const { id } = auth.requireRole(req, 'buyer');
    res.json({ items: market.cart(id) });
  });

  app.put('/api/cart/:productId', (req, res) => {
    const { id } = auth.requireRole(req, 'buyer');
    res.json({ items: market.addToCart(id, req.params.productId) });
  });

  app.delete('/api/cart/:productId', (req, res) => {
    const { id } = auth.requireRole(req, 'buyer');
    res.json({ items: market.removeFromCart(id, req.params.productId) });
  });

  app.get('/api/seller', (req, res) => {
    auth.requireRole(req, 'seller');
    res.json(market.sellerDashboard());
  });

  app.post('/api/seller/products', (req, res) => {
    const product = market.saveListing(req.body);
    res.status(201).json({ product });
  });

  app.put('/api/seller/products/:id', (req, res) => {
    res.json({ product: market.saveListing(req.body, req.params.id) });
  });

  app.delete('/api/seller/products/:id', (req, res) => {
    market.removeListing(req.params.id);
    res.status(204).end();
  });

  app.get('/api/product-images/:id', (req, res) => {
    const photo = market.getImage(req.params.id);
    if (!photo) throw new ApiError(404, 'NOT_FOUND', 'Фото не найдено');
    res.setHeader('Cache-Control', 'public, max-age=86400, immutable');
    res.type(photo.mime_type).send(Buffer.from(photo.content));
  });

  app.get('/api/admin', (req, res) => {
    auth.requireRole(req, 'admin');
    res.json(market.adminDashboard());
  });

  app.get('/api/admin/orders/:id', (req, res) => {
    auth.requireRole(req, 'admin');
    const orderId = Number(req.params.id);
    const order = Number.isSafeInteger(orderId) && orderId > 0 && repo.getOrderById(orderId);
    if (!order) throw new ApiError(404, 'NOT_FOUND', 'Заказ не найден');
    const { items, delivery, subtotal, shipping, total } = order;
    res.json({ items, delivery, subtotal, shipping, total });
  });

  app.patch('/api/admin/orders/:id/cancel', (req, res) => {
    const { id } = auth.requireRole(req, 'admin');
    const { number, status } = repo.cancelOrder(id, req.params.id, { admin: true });
    res.json({ order: { number, status } });
  });

  app.get('/api/health', (req, res) => {
    let dbOk = false;
    try {
      dbOk = repo.health();
    } catch (error) {
      dbOk = false;
    }
    if (!dbOk) {
      return res.status(503).json({
        status: 'error',
        db: 'error',
        uptime: Math.round(process.uptime()),
      });
    }
    return res.json({
      status: 'ok',
      db: 'ok',
      uptime: Math.round(process.uptime()),
    });
  });

  app.get('/api/products', (req, res, next) => {
    try {
      const filters = validateProductQuery(req.query);
      res.json(repo.listProducts(filters));
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/products/:id', (req, res, next) => {
    try {
      const product = repo.getProduct(req.params.id);
      if (!product) {
        throw new ApiError(404, 'NOT_FOUND', 'Вещь не найдена');
      }
      res.json({ product });
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/orders', (req, res, next) => {
    try {
      const { id: clientId } = auth.requireRole(req, 'buyer');
      const payload = validateOrder(req.body);
      const order = repo.createOrder({ clientId, ...payload });
      res.status(201).json({ order });
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/orders', (req, res, next) => {
    try {
      const { id: clientId } = auth.requireRole(req, 'buyer');
      res.json({ items: repo.listOrders(clientId) });
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/orders/:id', (req, res, next) => {
    try {
      const { id: clientId } = auth.requireRole(req, 'buyer');
      const order = repo.getOrder(clientId, req.params.id);
      if (!order) {
        throw new ApiError(404, 'NOT_FOUND', 'Заказ не найден');
      }
      res.json({ order });
    } catch (error) {
      next(error);
    }
  });

  app.patch('/api/orders/:id/cancel', (req, res, next) => {
    try {
      const { id: clientId } = auth.requireRole(req, 'buyer');
      res.json({ order: repo.cancelOrder(clientId, req.params.id) });
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/messages', (req, res, next) => {
    try {
      const clientId = getClientId(req);
      const payload = validateMessage(req.body);
      res.status(201).json({ message: repo.createMessage({ clientId, ...payload }) });
    } catch (error) {
      next(error);
    }
  });

  app.use('/api', (req, res) => {
    res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Маршрут API не найден' },
    });
  });

  app.use(express.static(path.join(__dirname, '..', 'public')));

  app.use((err, req, res, next) => {
    if (err instanceof ApiError) {
      return res.status(err.status).json({
        error: { code: err.code, message: err.message, fields: err.fields },
      });
    }
    if (err && err.type === 'entity.parse.failed') {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Некорректный JSON' },
      });
    }
    if (err && err.type === 'entity.too.large') {
      return res.status(413).json({
        error: { code: 'PAYLOAD_TOO_LARGE', message: 'Слишком большой запрос' },
      });
    }
    if (!quiet) console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: 'Внутренняя ошибка сервера' },
    });
  });

  return { app, db, repo };
}

module.exports = { createApp };
