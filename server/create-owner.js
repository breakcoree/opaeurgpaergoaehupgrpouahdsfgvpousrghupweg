const path = require('node:path');
const { openDb, initDb } = require('./db');
const { createAuth } = require('./auth');

async function main() {
  const [email] = process.argv.slice(2);
  const demo = email === '--demo';
  const password = process.env.OWNER_PASSWORD;
  if (demo && process.env.NODE_ENV === 'production') {
    throw new Error('Тестовый аккаунт доступен только в режиме разработки');
  }
  if (!demo && (!email || !password)) {
    throw new Error('Передайте email и OWNER_PASSWORD или укажите --demo для локальной проверки');
  }
  const dbPath = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'avitotype.db');
  const db = openDb(dbPath);
  try {
    initDb(db);
    const user = await createAuth(db).createUser({ email, password }, 'seller', { demo });
    console.log('Аккаунт владельца создан: %s', user.email);
  } finally {
    db.close();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
