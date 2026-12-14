AT.store = (function () {
  const KEYS = {
    client: 'at.client.v1',
    favorites: 'at.favorites.v1',
    theme: 'at.theme',
  };
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  let cachedClientId = null;
  let user = null;
  let cart = [];

  function notify() {
    document.dispatchEvent(new CustomEvent('at:store'));
  }

  function readRaw(key) {
    try {
      return localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function writeRaw(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      // Приватный режим или запрет хранилища: работаем без сохранения.
    }
    notify();
  }

  function readJson(key, fallback) {
    const raw = readRaw(key);
    if (!raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch (error) {
      try {
        localStorage.removeItem(key);
      } catch (removeError) {
        // Ничего не делаем, просто возвращаем дефолт.
      }
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      // Ничего не делаем, состояние останется в памяти до перезагрузки.
    }
    notify();
  }

  function fallbackUuid() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
      const random = (Math.random() * 16) | 0;
      const value = char === 'x' ? random : (random & 0x3) | 0x8;
      return value.toString(16);
    });
  }

  function getClientId() {
    if (cachedClientId) return cachedClientId;
    const stored = readRaw(KEYS.client);
    if (typeof stored === 'string' && UUID_RE.test(stored)) {
      cachedClientId = stored;
      return cachedClientId;
    }
    cachedClientId = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : fallbackUuid();
    writeRaw(KEYS.client, cachedClientId);
    return cachedClientId;
  }

  function cartItems() {
    return cart;
  }

  function cartHas(productId) {
    return cart.some((item) => item.productId === productId);
  }

  function favoriteIds() {
    const stored = readJson(KEYS.favorites, []);
    if (!Array.isArray(stored)) return [];
    return stored.filter((id) => typeof id === 'string');
  }

  function favoriteHas(productId) {
    return favoriteIds().includes(productId);
  }

  function toggleFavorite(productId) {
    const ids = favoriteIds();
    const index = ids.indexOf(productId);
    if (index === -1) {
      ids.push(productId);
      writeJson(KEYS.favorites, ids);
      return true;
    }
    ids.splice(index, 1);
    writeJson(KEYS.favorites, ids);
    return false;
  }

  function getTheme() {
    return readRaw(KEYS.theme) === 'dark' ? 'dark' : 'light';
  }

  function setTheme(theme) {
    writeRaw(KEYS.theme, theme === 'light' ? 'light' : 'dark');
  }

  return {
    init() {
      getClientId();
      document.documentElement.dataset.theme = getTheme();
    },
    get clientId() {
      return getClientId();
    },
    get user() {
      return user;
    },
    setAccount(next, items = []) {
      user = next;
      cart = items;
      notify();
    },
    cart: {
      items: cartItems,
      has: cartHas,
      count() {
        return cartItems().length;
      },
      subtotal() {
        return cartItems().reduce((sum, item) => sum + item.price, 0);
      },
    },
    favorites: {
      ids: favoriteIds,
      has: favoriteHas,
      toggle: toggleFavorite,
      count() {
        return favoriteIds().length;
      },
    },
    theme: {
      get: getTheme,
      set: setTheme,
    },
  };
})();
