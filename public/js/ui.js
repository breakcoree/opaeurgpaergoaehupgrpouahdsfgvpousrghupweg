AT.ui = (function () {
  let menuOpen = false;

  function byId(id) {
    return document.getElementById(id);
  }

  function applyTheme(theme) {
    const value = theme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = value;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', value === 'light' ? '#F2EEE3' : '#111110');
    }
    const button = byId('theme-toggle');
    if (button) {
      button.setAttribute(
        'aria-label',
        value === 'light' ? 'Включить тёмную тему' : 'Включить светлую тему',
      );
    }
  }

  function countLabel(id) {
    const count = id === 'fav' ? AT.store.favorites.count() : AT.store.cart.count();
    const word = AT.utils.plural(count, ['вещь', 'вещи', 'вещей']);
    const base = id === 'fav' ? 'Избранное' : 'Корзина';
    return count > 0 ? `${base}, ${count} ${word}` : base;
  }

  function updateCounts() {
    const fav = AT.store.favorites.count();
    const cart = AT.store.cart.count();
    const favCount = byId('fav-count');
    const cartCount = byId('cart-count');

    if (favCount) {
      favCount.textContent = String(fav);
      favCount.hidden = fav === 0;
    }
    if (cartCount) {
      cartCount.textContent = String(cart);
      cartCount.hidden = cart === 0;
    }

    const favLink = byId('fav-link');
    const cartLink = byId('cart-link');
    if (favLink) favLink.setAttribute('aria-label', countLabel('fav'));
    if (cartLink) cartLink.setAttribute('aria-label', countLabel('cart'));
  }

  function setActiveNav(path) {
    let key = path.split('/')[1] || '';
    if (key === 'product') key = 'catalog';
    document.querySelectorAll('.site-nav a[data-nav]').forEach((link) => {
      if (link.dataset.nav === key) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function focusHeading() {
    const heading = document.querySelector('#app h1');
    if (!heading) return;
    heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
  }

  function toast(message, type = 'info') {
    const region = byId('toasts');
    if (!region) return;
    const item = document.createElement('div');
    item.className = `toast toast--${type}`;
    const label = type === 'success' ? 'Готово' : type === 'error' ? 'Ошибка' : 'Сообщение';
    const title = document.createElement('strong');
    title.textContent = label;
    const text = document.createElement('span');
    text.className = 'toast__text';
    text.textContent = message;
    item.append(title, text);
    region.append(item);

    while (region.children.length > 3) {
      region.firstElementChild.remove();
    }
    setTimeout(() => item.remove(), 4200);
  }

  function openMenu() {
    menuOpen = true;
    document.body.dataset.menu = 'open';
    const button = byId('menu-toggle');
    const text = byId('menu-toggle-text');
    if (button) {
      button.setAttribute('aria-expanded', 'true');
      button.setAttribute('aria-label', 'Закрыть меню');
    }
    if (text) text.textContent = 'Закрыть';
    const firstLink = document.querySelector('#site-nav a');
    if (firstLink) firstLink.focus();
  }

  function closeMenu(returnFocus = false) {
    const wasOpen = menuOpen;
    menuOpen = false;
    document.body.removeAttribute('data-menu');
    const button = byId('menu-toggle');
    const text = byId('menu-toggle-text');
    if (button) {
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-label', 'Меню');
    }
    if (text) text.textContent = 'Меню';
    if (wasOpen && returnFocus && button) button.focus();
  }

  function toggleMenu() {
    if (menuOpen) closeMenu(true);
    else openMenu();
  }

  function afterRender(path) {
    updateCounts();
    setActiveNav(path);
    closeMenu();
    focusHeading();
  }

  function init() {
    applyTheme(AT.store.theme.get());
    updateCounts();

    const themeButton = byId('theme-toggle');
    if (themeButton) {
      themeButton.addEventListener('click', () => {
        const next = AT.store.theme.get() === 'light' ? 'dark' : 'light';
        AT.store.theme.set(next);
        applyTheme(next);
      });
    }

    const menuButton = byId('menu-toggle');
    if (menuButton) {
      menuButton.addEventListener('click', toggleMenu);
    }

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeMenu(true);
    });

    document.addEventListener('click', (event) => {
      if (menuOpen && !event.target.closest('.site-header')) {
        closeMenu(true);
      }
    });

    document.addEventListener('at:store', updateCounts);

    document.querySelectorAll('.site-nav a, .footer-nav a').forEach((link) => {
      link.addEventListener('click', () => closeMenu());
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 900) closeMenu();
    });
  }

  return {
    init,
    updateCounts,
    applyTheme,
    setActiveNav,
    focusHeading,
    afterRender,
    toast,
    closeMenu,
  };
})();
