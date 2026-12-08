const express = require('express');
const { openDb, initDb } = require('./db');
const { createRepo } = require('./repo');
const { validateProductQuery } = require('./validate');
const { ApiError } = require('./errors');

function createApp({ dbPath, quiet = false } = {}) {
  const db = initDb(openDb(dbPath));
  const repo = createRepo(db);
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      db: repo.health() ? 'ok' : 'error',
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

  app.use((err, req, res, next) => {
    if (err instanceof ApiError) {
      return res.status(err.status).json({
        error: { code: err.code, message: err.message, fields: err.fields },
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
