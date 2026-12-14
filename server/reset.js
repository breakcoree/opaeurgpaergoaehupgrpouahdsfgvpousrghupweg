const path = require('node:path');
const { openDb, initDb } = require('./db');
const { createRepo } = require('./repo');

const dbPath =
  process.env.DB_PATH || path.join(__dirname, '..', 'data', 'avitotype.db');
const db = initDb(openDb(dbPath));

createRepo(db).resetDemoData();
db.close();
console.log('Исходный каталог восстановлен:', dbPath);
