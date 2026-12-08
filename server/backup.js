const fs = require('node:fs');
const path = require('node:path');
const { openDb } = require('./db');

const dbPath =
  process.env.DB_PATH || path.join(__dirname, '..', 'data', 'avitotype.db');
const backupDir = path.join(__dirname, '..', 'backups');
fs.mkdirSync(backupDir, { recursive: true });

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const target = path.join(backupDir, `avitotype-${stamp}.db`);
const db = openDb(dbPath);

db.exec(`VACUUM INTO '${target.replaceAll("'", "''")}'`);
db.close();
console.log('Копия базы:', target);
