const path = require('node:path');
const { openDb, initDb } = require('./db');
const { createAuth } = require('./auth');

async function main() {
  const [email] = process.argv.slice(2);
  const local = email === '--local';
  const password = process.env.ADMIN_PASSWORD;
  if (local && process.env.NODE_ENV === 'production') {
    throw new Error('В production создавайте администратора с email и паролем');
  }
  if (!local && (!email || !password)) {
    throw new Error('Укажите email и передайте пароль через ADMIN_PASSWORD');
  }
  const dbPath = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'avitotype.db');
  const db = openDb(dbPath);
  try {
    initDb(db);
    const user = await createAuth(db).createUser({ email, password }, 'admin', { demo: local });
    console.log('Администратор создан: %s', user.email);
  } finally {
    db.close();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
