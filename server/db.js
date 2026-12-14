const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { seedProducts } = require('./seed');

function openDb(dbPath) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  return db;
}

function initDb(db) {
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  db.exec(schema);
  db.exec("UPDATE users SET role = 'buyer' WHERE role = 'seller' AND id NOT IN (SELECT user_id FROM site_owner)");
  seedProducts(db);
  return db;
}

module.exports = { openDb, initDb };
