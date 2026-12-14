AT.ui = (function () {
  const mobile = window.matchMedia('(max-width: 980px)');
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  let menuOpen = false;
  let revealObserver;
  const countAnimations = new WeakMap();

  function byId(id) {
    return document.getElementById(id);
  }

  function applyTheme(theme) {
    const value = theme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = value;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', value === 'light' ? '#F7F5F0' : '#141413');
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

  function updateCount(element, count) {
    if (!element) return;
    const value = String(count);
    const changed = element.textContent !== value;
    element.textContent = value;
    element.hidden = count === 0;
    if (!changed || !count || !motion.matches || !element.animate) return;

    countAnimations.get(element)?.cancel();
    countAnimations.set(element, element.animate(
      [{ transform: 'scale(.82)' }, { transform: 'scale(1.16)', offset: 0.55 }, { transform: 'scale(1)' }],
      { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' },
    ));
  }

  function updateCounts() {
    updateCount(byId('fav-count'), AT.store.favorites.count());
    updateCount(byId('cart-count'), AT.store.cart.count());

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
    setTimeout(() => {
      if (!item.isConnected || !motion.matches) {
        item.remove();
        return;
      }
      item.classList.add('toast--leaving');
      setTimeout(() => item.remove(), 180);
    }, 4200);
  }

  function openMenu() {
    menuOpen = true;
    document.body.dataset.menu = 'open';
    byId('site-nav').inert = false;
    byId('app').inert = true;
    document.querySelector('.site-footer').inert = true;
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
    byId('site-nav').inert = mobile.matches;
    const app = byId('app');
    app.inert = app.hasAttribute('aria-busy');
    document.querySelector('.site-footer').inert = false;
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

  function revealHomeSections() {
    revealObserver?.disconnect();
    if (!motion.matches || !('IntersectionObserver' in window)) return;
    const sections = document.querySelectorAll('#app > .hero ~ section');
    if (!sections.length) return;
    revealObserver = new IntersectionObserver((entries, observer) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        target.dataset.reveal = 'visible';
        observer.unobserve(target);
      }
    }, { threshold: 0.04 });

    for (const section of sections) {
      section.dataset.reveal = 'pending';
      revealObserver.observe(section);
    }
  }

  function afterRender(path) {
    updateCounts();
    setActiveNav(path);
    closeMenu();
    revealHomeSections();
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

    mobile.addEventListener('change', () => closeMenu());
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
