const { randomUUID, randomBytes, createHash, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');
const { ApiError } = require('./errors');
const { isEmail } = require('./validate');

const deriveKey = promisify(scrypt);
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const COOKIE = 'at_session';
const LOCAL_LOGINS = { seller: 'owner', admin: 'admin' };
const localLogins = new Set(Object.values(LOCAL_LOGINS));
const permissionsByRole = {
  buyer: ['buyer'],
  admin: ['admin'],
  seller: ['seller', 'admin', 'buyer'],
};

function publicAccount({ id, email, role }) {
  return { id, email, role, permissions: permissionsByRole[role] };
}

function isLocalRequest(req) {
  return process.env.NODE_ENV !== 'production' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(req.hostname) &&
    ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress) &&
    !req.get('Forwarded') && !req.get('X-Forwarded-For');
}

function acceptsLocalLogin(req, user) {
  return !localLogins.has(user.email) ||
    (LOCAL_LOGINS[user.role] === user.email && isLocalRequest(req));
}

function credentials(body) {
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = body?.password;
  if (email.length > 254 || !isEmail(email) ||
      typeof password !== 'string' || password.length < 8 || password.length > 128) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Введите email и пароль от 8 до 128 символов');
  }
  return { email, password };
}

function tokenHash(token) {
  return createHash('sha256').update(token).digest('hex');
}

function createAuth(db) {
  const findEmail = db.prepare('SELECT * FROM users WHERE email = ?');
  const insertUser = db.prepare(
    'INSERT INTO users (id, email, password_hash, salt, role) VALUES (?, ?, ?, ?, ?)',
  );
  const cookieOptions = {
    httpOnly: true,
    sameSite: 'strict',
    path: '/',
    secure: process.env.COOKIE_SECURE === '1',
  };

  function requestToken(req) {
    return (req.get('cookie') || '').match(/(?:^|;\s*)at_session=([a-f0-9]{64})(?:;|$)/)?.[1];
  }

  function userFor(req) {
    const token = requestToken(req);
    if (!token) return null;
    const user = db.prepare(
      'SELECT u.id, u.email, u.role FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?',
    ).get(tokenHash(token), Date.now());
    if (!user || !acceptsLocalLogin(req, user)) return null;
    return publicAccount(user);
  }

  function requireRole(req, role) {
    const user = userFor(req);
    if (!user) throw new ApiError(401, 'AUTH_REQUIRED', 'Войдите в аккаунт');
    if (!user.permissions.includes(role)) throw new ApiError(403, 'FORBIDDEN', 'Этот раздел недоступен для вашей роли');
    return user;
  }

  function endSession(req, res) {
    const token = requestToken(req);
    if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash(token));
    res.clearCookie(COOKIE, cookieOptions);
  }

  function startSession(req, res, user) {
    const previous = requestToken(req);
    const token = randomBytes(32).toString('hex');
    const now = Date.now();
    db.prepare('DELETE FROM sessions WHERE expires_at <= ? OR token_hash = ?')
      .run(now, previous ? tokenHash(previous) : '');
    db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
      .run(tokenHash(token), user.id, now + SESSION_MS);
    res.cookie(COOKIE, token, { ...cookieOptions, maxAge: SESSION_MS });
  }

  async function createUser(body, role, { demo = false } = {}) {
    const localLogin = demo && LOCAL_LOGINS[role];
    const { email, password } = localLogin
      ? { email: localLogin, password: localLogin }
      : credentials(body);
    const id = randomUUID();
    const salt = randomBytes(16).toString('hex');
    const hash = await deriveKey(password, salt, 64);
    db.exec('BEGIN IMMEDIATE');
    try {
      if (role === 'seller' && db.prepare('SELECT 1 FROM site_owner').get()) {
        throw new ApiError(409, 'OWNER_EXISTS', 'Аккаунт владельца уже создан');
      }
      if (findEmail.get(email)) {
        throw new ApiError(409, 'EMAIL_TAKEN', 'Этот email уже зарегистрирован');
      }
      insertUser.run(id, email, hash.toString('hex'), salt, role);
      if (role === 'seller') {
        db.prepare('INSERT INTO site_owner (singleton, user_id) VALUES (1, ?)').run(id);
      }
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
    return publicAccount({ id, email, role });
  }

  async function login(req) {
    const body = req.body;
    const suppliedLogin = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const localLogin = localLogins.has(suppliedLogin);
    if (localLogin && (!isLocalRequest(req) || typeof body.password !== 'string' || body.password.length > 128)) {
      throw new ApiError(401, 'BAD_CREDENTIALS', 'Неверный логин или пароль');
    }
    const { email, password } = localLogin
      ? { email: suppliedLogin, password: body.password }
      : credentials(body);
    const row = findEmail.get(email);
    const hash = await deriveKey(password, row?.salt || '00000000000000000000000000000000', 64);
    if (!row || !acceptsLocalLogin(req, row) || !timingSafeEqual(hash, Buffer.from(row.password_hash, 'hex'))) {
      throw new ApiError(401, 'BAD_CREDENTIALS', 'Неверный логин или пароль');
    }
    return publicAccount(row);
  }

  return { createUser, login, userFor, requireRole, startSession, endSession };
}

module.exports = { createAuth };
