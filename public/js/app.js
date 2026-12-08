(function () {
  const main = document.getElementById('app');
  let token = 0;

  const routes = [
    { re: /^\/$/, name: 'home' },
    { re: /^\/catalog$/, name: 'catalog' },
    { re: /^\/product\/([^/]+)$/, name: 'product', params: ['id'] },
    { re: /^\/favorites$/, name: 'favorites' },
    { re: /^\/cart$/, name: 'cart' },
    { re: /^\/checkout$/, name: 'checkout' },
    { re: /^\/success\/([^/]+)$/, name: 'success', params: ['id'] },
    { re: /^\/orders$/, name: 'orders' },
    { re: /^\/about$/, name: 'about' },
    { re: /^\/contacts$/, name: 'contacts' },
    { re: /^\/seller$/, name: 'seller' },
  ];

  function parsePath() {
    const raw = window.location.hash || '#/';
    let path = raw.slice(1);
    if (!path.startsWith('/')) path = `/${path}`;
    const queryIndex = path.indexOf('?');
    if (queryIndex !== -1) path = path.slice(0, queryIndex);
    path = path.replace(/\/+$/, '');
    return path || '/';
  }

  function matchRoute(path) {
    for (const route of routes) {
      const match = path.match(route.re);
      if (!match) continue;
      const params = (route.params || []).map((name, index) => {
        try {
          return decodeURIComponent(match[index + 1]);
        } catch (error) {
          return match[index + 1];
        }
      });
      return { name: route.name, params };
    }
    return null;
  }

  function setTitle(title) {
    document.title = title || 'AvitoType';
  }

  function renderNotFound() {
    main.innerHTML = AT.views.notFound();
    setTitle('Страница не найдена: AvitoType');
    AT.ui.afterRender(parsePath());
  }

  async function render() {
    const current = ++token;
    const path = parsePath();
    const route = matchRoute(path);

    main.innerHTML = AT.views.loading();
    window.scrollTo(0, 0);
    AT.ui.setActiveNav(path);

    if (!route || typeof AT.views[route.name] !== 'function') {
      if (current === token) renderNotFound();
      return;
    }

    try {
      const result = await AT.views[route.name](...route.params);
      if (current !== token) return;
      main.innerHTML = result.html;
      setTitle(result.title);
      AT.ui.afterRender(path);
      if (typeof result.mount === 'function') result.mount();
    } catch (error) {
      if (current !== token) return;
      if (error instanceof AT.api.ApiError && error.status === 404) {
        renderNotFound();
        return;
      }
      if (!(error instanceof AT.api.ApiError)) {
        console.error(error);
      }
      main.innerHTML = AT.views.errorState(error);
      setTitle('Ошибка: AvitoType');
      AT.ui.afterRender(path);
    }
  }

  function updateFavoriteButtons(id, active, title) {
    document.querySelectorAll('[data-action="toggle-fav"]').forEach((button) => {
      if (button.dataset.id !== id) return;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute(
        'aria-label',
        `${active ? 'Убрать из избранного' : 'В избранное'}: ${title}`,
      );
    });
  }

  function updateCartButtons(id, inCart) {
    document.querySelectorAll('[data-action="add-cart"]').forEach((button) => {
      if (button.dataset.id !== id) return;
      button.disabled = inCart;
      button.textContent = inCart ? 'В корзине' : 'В корзину';
    });
  }

  async function handleAction(element) {
    if (!element || element.disabled) return;
    const action = element.dataset.action;

    if (action === 'retry') {
      await render();
      return;
    }

    const id = element.dataset.id || '';
    if (!id) return;

    if (action === 'add-cart') {
      let product = AT.cache.products[id];
      if (!product) {
        product = await AT.api.getProduct(id);
        AT.cache.products[id] = product;
      }
      if (product.status === 'sold') {
        AT.ui.toast('Эта вещь уже продана', 'error');
        return;
      }
      const added = AT.store.cart.add(product);
      if (added) {
        AT.ui.toast(`${product.title}: в корзине`, 'success');
        updateCartButtons(id, true);
      } else {
        AT.ui.toast('Эта вещь уже в корзине', 'info');
      }
      return;
    }

    if (action === 'remove-cart') {
      AT.store.cart.remove(id);
      AT.ui.toast('Вещь убрана из корзины', 'success');
      await render();
      return;
    }

    if (action === 'toggle-fav') {
      const product = AT.cache.products[id];
      const title = product ? product.title : 'Вещь';
      const added = AT.store.favorites.toggle(id);
      updateFavoriteButtons(id, added, title);
      AT.ui.toast(
        added ? `${title}: в избранном` : `${title}: убрано из избранного`,
        'success',
      );
      if (!added && parsePath() === '/favorites') {
        await render();
      }
    }
  }

  function bindGlobal() {
    document.addEventListener('click', (event) => {
      const element = event.target.closest('[data-action]');
      if (!element) return;
      handleAction(element).catch((error) => {
        console.error(error);
        AT.ui.toast('Не удалось выполнить действие', 'error');
      });
    });
  }

  function init() {
    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
    }
    AT.store.init();
    AT.ui.init();
    bindGlobal();
    render();
  }

  window.addEventListener('hashchange', render);

  AT.app = {
    render,
    refresh: render,
    navigate(hash) {
      const next = hash.startsWith('#') ? hash : `#${hash}`;
      if (window.location.hash === next) render();
      else window.location.hash = next;
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
