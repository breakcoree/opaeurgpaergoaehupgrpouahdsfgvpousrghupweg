const express = require('express');
const path = require('node:path');
const { openDb, initDb } = require('./db');
const { createRepo } = require('./repo');
const { validateProductQuery, validateOrder, validateMessage } = require('./validate');
const { ApiError } = require('./errors');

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

  app.use(express.json({ limit: '16kb' }));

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
      const clientId = getClientId(req);
      const payload = validateOrder(req.body);
      const order = repo.createOrder({ clientId, ...payload });
      res.status(201).json({ order });
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/orders', (req, res, next) => {
    try {
      const clientId = getClientId(req);
      res.json({ items: repo.listOrders(clientId) });
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/orders/:id', (req, res, next) => {
    try {
      const clientId = getClientId(req);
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
      const clientId = getClientId(req);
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
