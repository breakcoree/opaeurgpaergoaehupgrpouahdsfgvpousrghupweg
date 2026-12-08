const path = require('node:path');
const { createApp } = require('./app');

const port = Number(process.env.PORT || 3000);
const dbPath = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'avitotype.db');
const { app, db } = createApp({ dbPath });

const server = app.listen(port, () => {
  console.log(`AvitoType: http://localhost:${port}`);
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
