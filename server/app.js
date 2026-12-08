const express = require('express');
const { openDb } = require('./db');
const { ApiError } = require('./errors');

function createApp({ dbPath, quiet = false } = {}) {
  const db = openDb(dbPath);
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (req, res) => {
    const row = db.prepare('SELECT 1 AS ok').get();
    res.json({
      status: 'ok',
      db: row.ok === 1 ? 'ok' : 'error',
      uptime: Math.round(process.uptime()),
    });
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

  return { app, db };
}

module.exports = { createApp };
