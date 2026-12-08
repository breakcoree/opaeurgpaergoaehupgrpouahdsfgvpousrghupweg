AT.store = (function () {
  const KEYS = {
    client: 'at.client.v1',
    cart: 'at.cart.v1',
    favorites: 'at.favorites.v1',
    theme: 'at.theme',
  };
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  let cachedClientId = null;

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

  function isCartItem(item) {
    return Boolean(
      item &&
        typeof item.productId === 'string' &&
        typeof item.title === 'string' &&
        typeof item.code === 'string' &&
        Number.isFinite(item.price),
    );
  }

  function cartItems() {
    const stored = readJson(KEYS.cart, []);
    if (!Array.isArray(stored)) return [];
    return stored.filter(isCartItem);
  }

  function cartHas(productId) {
    return cartItems().some((item) => item.productId === productId);
  }

  function addToCart(product) {
    const items = cartItems();
    if (items.some((item) => item.productId === product.id)) {
      return false;
    }
    items.push({
      productId: product.id,
      title: product.title,
      code: product.code,
      price: product.price,
      size: product.size,
      condition: product.condition,
      image: product.image,
      alt: product.alt,
      addedAt: new Date().toISOString(),
    });
    writeJson(KEYS.cart, items);
    return true;
  }

  function removeFromCart(productId) {
    writeJson(
      KEYS.cart,
      cartItems().filter((item) => item.productId !== productId),
    );
  }

  function clearCart() {
    writeJson(KEYS.cart, []);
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
    return readRaw(KEYS.theme) === 'light' ? 'light' : 'dark';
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
    cart: {
      items: cartItems,
      has: cartHas,
      add: addToCart,
      remove: removeFromCart,
      clear: clearCart,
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
