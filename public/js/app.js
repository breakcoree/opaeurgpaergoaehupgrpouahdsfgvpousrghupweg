(function () {
  const main = document.getElementById('app');
  let token = 0;
  let loadingTimer;

  const routes = [
    { re: /^\/$/, name: 'home' },
    { re: /^\/catalog$/, name: 'catalog' },
    { re: /^\/product\/([^/]+)$/, name: 'product', params: ['id'] },
    { re: /^\/favorites$/, name: 'favorites' },
    { re: /^\/cart$/, name: 'cart', role: 'buyer' },
    { re: /^\/checkout$/, name: 'checkout', role: 'buyer' },
    { re: /^\/success\/([^/]+)$/, name: 'success', role: 'buyer', params: ['id'] },
    { re: /^\/orders$/, name: 'orders', role: 'buyer' },
    { re: /^\/account$/, name: 'account' },
    { re: /^\/admin$/, name: 'admin', role: 'admin' },
    { re: /^\/about$/, name: 'about' },
    { re: /^\/contacts$/, name: 'contacts' },
    { re: /^\/seller$/, name: 'sellerDashboard', role: 'seller' },
    { re: /^\/seller\/products\/([^/]+)\/edit$/, name: 'sellerEdit', params: ['id'], role: 'seller' },
    { re: /^\/seller\/calculator$/, name: 'seller', role: 'seller' },
  ];

  function parsePath(raw = window.location.hash || '#/') {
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
      return { ...route, params };
    }
    return null;
  }

  function hasAccess(user, role) {
    return !role || Boolean(user?.permissions?.includes(role));
  }

  function canVisit(user, path) {
    if (!path?.startsWith('/')) return false;
    const route = matchRoute(parsePath('#' + path));
    return Boolean(route && hasAccess(user, route.role));
  }

  function setTitle(title) {
    document.title = title || 'AvitoType';
  }

  function commitPage(html, title, path) {
    clearTimeout(loadingTimer);
    main.innerHTML = html;
    main.removeAttribute('aria-busy');
    window.scrollTo({ top: 0, behavior: 'instant' });
    setTitle(title);
    AT.ui.afterRender(path);
  }

  function renderNotFound(path) {
    commitPage(AT.views.notFound(), 'Страница не найдена: AvitoType', path);
  }

  async function render() {
    const current = ++token;
    const path = parsePath();
    const route = matchRoute(path);

    clearTimeout(loadingTimer);
    main.setAttribute('aria-busy', 'true');
    AT.ui.closeMenu();
    AT.ui.setActiveNav(path);
    loadingTimer = setTimeout(() => {
      if (current !== token) return;
      main.innerHTML = AT.views.loading();
      window.scrollTo({ top: 0, behavior: 'instant' });
    }, 140);

    if (!route || typeof AT.views[route.name] !== 'function') {
      if (current === token) renderNotFound(path);
      return;
    }

    try {
      const { user } = await AT.api.request('/api/auth/me');
      let items = [];
      if (hasAccess(user, 'buyer')) {
        ({ items } = await AT.api.request('/api/cart'));
      }
      if (current !== token) return;
      AT.store.setAccount(user, items);
      const accountLink = document.getElementById('account-link');
      accountLink.textContent = user ? 'Аккаунт' : 'Войти';
      const result = !hasAccess(user, route.role)
        ? AT.views.access(route.role, user, path)
        : await AT.views[route.name](...route.params);
      if (current !== token) return;
      commitPage(result.html, result.title, path);
      if (typeof result.mount === 'function') result.mount();
    } catch (error) {
      if (current !== token) return;
      if (error instanceof AT.api.ApiError && error.status === 404) {
        renderNotFound(path);
        return;
      }
      if (!(error instanceof AT.api.ApiError)) {
        console.error(error);
      }
      commitPage(AT.views.errorState(error), 'Ошибка: AvitoType', path);
    }
  }

  function updateFavoriteButtons(id, active, title) {
    document.querySelectorAll('[data-action="toggle-fav"]').forEach((button) => {
      if (button.dataset.id !== id) return;
      const productButton = button.classList.contains('btn--favorite');
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute(
        'aria-label',
        `${productButton
          ? (active ? 'В избранном' : 'В избранное')
          : (active ? 'Убрать из избранного' : 'В избранное')}: ${title}`,
      );
      if (productButton) {
        button.innerHTML = `${AT.utils.icon('heart')} ${active ? 'В избранном' : 'В избранное'}`;
      }
    });
  }

  function updateCartButtons(id, inCart) {
    document.querySelectorAll('[data-action="add-cart"]').forEach((button) => {
      if (button.dataset.id !== id) return;
      button.disabled = inCart;
      button.textContent = inCart ? 'В корзине' : 'В корзину';
    });
  }

  function setFieldError(form, name, message) {
    const field = form.querySelector(`[data-field="${name}"]`);
    const error = form.querySelector(`[data-error-for="${name}"]`);
    if (field) field.classList.add('field--error');
    if (error) error.textContent = message;
    form.querySelectorAll(`[name="${name}"]`).forEach((input) => {
      input.setAttribute('aria-invalid', 'true');
    });
  }

  function clearFormErrors(form) {
    form.querySelectorAll('.field--error').forEach((field) => {
      field.classList.remove('field--error');
    });
    form.querySelectorAll('[data-error-for]').forEach((error) => {
      error.textContent = '';
    });
    form.querySelectorAll('[aria-invalid="true"]').forEach((input) => {
      input.removeAttribute('aria-invalid');
    });
    const alert = form.querySelector('.form-alert');
    if (alert) {
      alert.hidden = true;
      alert.textContent = '';
    }
  }

  function focusFirstError(form) {
    const input = form.querySelector(
      '.field--error input, .field--error select, .field--error textarea',
    );
    if (input) input.focus();
  }

  function showFormAlert(form, message, link) {
    const alert = form.querySelector('.form-alert');
    if (!alert) return;
    alert.textContent = message;
    if (link) {
      const anchor = document.createElement('a');
      anchor.href = link.href;
      anchor.textContent = link.text;
      alert.append(' ', anchor);
    }
    alert.hidden = false;
  }

  async function handleCheckout(form) {
    if (form.dataset.busy === 'true') return;
    clearFormErrors(form);
    const el = form.elements;
    const fields = {};

    const name = el.name.value.trim();
    const phone = AT.utils.normalizePhone(el.phone.value);
    const email = el.email.value.trim().toLowerCase();
    const city = el.city.value.trim();
    const delivery = el.delivery.value;
    const address = el.address.value.trim();
    const comment = el.comment.value.trim();

    if (name.length < 2 || name.length > 60) fields.name = 'Имя от 2 до 60 символов';
    if (!phone) fields.phone = 'Телефон в формате +7 900 000-00-00';
    if (!AT.utils.isEmail(email)) fields.email = 'Некорректный email';
    if (city.length < 2 || city.length > 60) fields.city = 'Город от 2 до 60 символов';
    if (!['courier', 'pvz', 'pickup'].includes(delivery)) {
      fields.delivery = 'Выберите способ доставки';
    }
    if (delivery !== 'pickup' && (address.length < 5 || address.length > 160)) {
      fields.address = 'Адрес от 5 до 160 символов';
    }
    if (address.length > 160) fields.address = 'Адрес до 160 символов';
    if (comment.length > 500) fields.comment = 'Комментарий до 500 символов';
    if (!el.agreement.checked) fields.agreement = 'Подтвердите данные заказа';

    if (Object.keys(fields).length > 0) {
      Object.entries(fields).forEach(([key, message]) => setFieldError(form, key, message));
      focusFirstError(form);
      return;
    }

    const submit = form.querySelector('[data-submit]');
    form.dataset.busy = 'true';
    if (submit) {
      submit.disabled = true;
      submit.textContent = 'Оформляем...';
    }

    try {
      const order = await AT.api.createOrder({
        items: AT.store.cart.items().map((item) => ({ productId: item.productId })),
        customer: { name, phone, email, city, address, comment },
        delivery,
      });
      AT.app.navigate(`#/success/${order.id}`);
    } catch (error) {
      if (error instanceof AT.api.ApiError && error.fields) {
        Object.entries(error.fields).forEach(([key, message]) => {
          setFieldError(form, key, message);
        });
        focusFirstError(form);
      }
      if (error instanceof AT.api.ApiError && error.status === 409) {
        showFormAlert(form, error.message, { href: '#/cart', text: 'Вернуться в корзину' });
      } else if (error instanceof AT.api.ApiError && error.status === 0) {
        showFormAlert(form, error.message);
      } else {
        showFormAlert(form, error.message || 'Не удалось оформить заказ.');
      }
      AT.ui.toast(error.message || 'Не удалось оформить заказ', 'error');
    } finally {
      delete form.dataset.busy;
      if (submit) {
        submit.disabled = false;
        submit.textContent = 'Подтвердить заказ';
      }
    }
  }

  async function handleContact(form) {
    if (form.dataset.busy === 'true') return;
    clearFormErrors(form);
    const el = form.elements;
    const name = el.name.value.trim();
    const email = el.email.value.trim().toLowerCase();
    const text = el.text.value.trim();
    const fields = {};

    if (name.length < 2 || name.length > 60) fields.name = 'Имя от 2 до 60 символов';
    if (!AT.utils.isEmail(email)) fields.email = 'Некорректный email';
    if (text.length < 10 || text.length > 1000) fields.text = 'Сообщение от 10 до 1000 символов';

    if (Object.keys(fields).length > 0) {
      Object.entries(fields).forEach(([key, message]) => setFieldError(form, key, message));
      focusFirstError(form);
      return;
    }

    const submit = form.querySelector('[type="submit"]');
    form.dataset.busy = 'true';
    if (submit) {
      submit.disabled = true;
      submit.textContent = 'Отправляем...';
    }

    try {
      await AT.api.sendMessage({ name, email, text });
      form.hidden = true;
      const success = document.getElementById('contact-success');
      if (success) {
        success.hidden = false;
        const heading = success.querySelector('h2');
        if (heading) heading.focus();
      }
      AT.ui.toast('Сообщение сохранено', 'success');
    } catch (error) {
      if (error instanceof AT.api.ApiError && error.fields) {
        Object.entries(error.fields).forEach(([key, message]) => {
          setFieldError(form, key, message);
        });
        focusFirstError(form);
      }
      showFormAlert(form, error.message || 'Не удалось отправить сообщение');
      AT.ui.toast(error.message || 'Не удалось отправить сообщение', 'error');
    } finally {
      delete form.dataset.busy;
      if (submit) {
        submit.disabled = false;
        submit.textContent = 'Отправить сообщение';
      }
    }
  }

  function handleSeller(form) {
    clearFormErrors(form);
    const el = form.elements;
    const option = el.productId.selectedOptions[0];
    const fields = {};
    const rawWas = el.was.value.trim();
    const rawLeft = el.left.value.trim();
    const was = Number(rawWas);
    const left = Number(rawLeft);

    if (!option) fields.productId = 'Выберите вещь';
    if (rawWas === '' || !Number.isInteger(was) || was < 0 || was > 10000) {
      fields.was = 'Целое число от 0 до 10 000';
    }
    if (rawLeft === '' || !Number.isInteger(left) || left < 0 || left > 10000) {
      fields.left = 'Целое число от 0 до 10 000';
    }
    if (!fields.was && !fields.left && left > was) {
      fields.left = 'Осталось не может быть больше, чем было';
    }

    const result = document.getElementById('seller-result');
    if (Object.keys(fields).length > 0) {
      Object.entries(fields).forEach(([key, message]) => setFieldError(form, key, message));
      focusFirstError(form);
      if (result) {
        result.innerHTML = '<p class="note">Исправьте поля и попробуйте снова.</p>';
      }
      return;
    }

    const price = Number(option.dataset.price);
    const title = option.dataset.title;
    const sold = was - left;
    const revenue = sold * price;

    if (result) {
      result.innerHTML = `<div class="calc-result__row">
        <p class="calc-result__label">Ушло со склада</p>
        <p class="calc-result__value">${sold} шт.</p>
      </div>
      <div class="calc-result__row">
        <p class="calc-result__label">Выручка по цене «${AT.utils.escapeHtml(title)}»</p>
        <p class="calc-result__value">${AT.utils.formatPrice(revenue)}</p>
      </div>
      <p class="note">Расчёт по цене из каталога. Ничего не сохраняется.</p>`;
      result.classList.remove('calc-result--in');
      void result.offsetWidth;
      result.classList.add('calc-result--in');
    }
  }

  async function handleAction(element) {
    if (!element || element.disabled) return;
    const action = element.dataset.action;

    if (action === 'retry') {
      await render();
      return;
    }

    if (action === 'contact-again') {
      const form = document.querySelector('[data-form="contacts"]');
      const success = document.getElementById('contact-success');
      if (form) {
        form.hidden = false;
        form.reset();
        clearFormErrors(form);
        if (form.elements.name) form.elements.name.focus();
      }
      if (success) success.hidden = true;
      return;
    }

    const id = element.dataset.id || '';
    if (!id) return;

    if (action === 'add-cart' || action === 'remove-cart') {
      if (!AT.store.user) {
        AT.app.navigate('#/account?next=' + encodeURIComponent(parsePath()));
        return;
      }
      if (!hasAccess(AT.store.user, 'buyer')) {
        AT.ui.toast('Корзина недоступна для вашей роли', 'error');
        return;
      }
      const user = AT.store.user;
      const adding = action === 'add-cart';
      element.disabled = true;
      try {
        const { items } = await AT.api.request('/api/cart/' + encodeURIComponent(id), {
          method: adding ? 'PUT' : 'DELETE',
        });
        if (AT.store.user?.id !== user.id) return;
        AT.store.setAccount(user, items);
        AT.ui.toast(adding ? 'Вещь добавлена в корзину' : 'Вещь убрана из корзины', 'success');
        if (adding) updateCartButtons(id, true);
        else await render();
      } catch (error) {
        if (error.status === 401) {
          AT.app.navigate('#/account?next=' + encodeURIComponent(parsePath()));
        } else {
          AT.ui.toast(error.message, 'error');
        }
      } finally {
        element.disabled = AT.store.cart.has(id) && adding;
      }
      return;
    }

    if (action === 'cancel-order') {
      const card = element.closest('.order-card');
      const number = card
        ? card.querySelector('.order-card__number').textContent.trim()
        : 'заказ';
      if (!window.confirm(`Отменить ${number}?`)) return;
      try {
        await AT.api.cancelOrder(id);
        AT.ui.toast('Заказ отменён', 'success');
        await render();
      } catch (error) {
        AT.ui.toast(error.message || 'Не удалось отменить заказ', 'error');
      }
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

    document.addEventListener('error', (event) => {
      const image = event.target;
      if (!(image instanceof HTMLImageElement)) return;
      if (image.dataset.fallback === 'true') return;
      image.dataset.fallback = 'true';
      image.classList.add('img--failed');
      setTimeout(() => {
        image.src = '/assets/img/placeholder.svg';
      }, 0);
    }, true);

    document.addEventListener('load', (event) => {
      if (event.target instanceof HTMLImageElement) {
        event.target.classList.add('is-loaded');
      }
    }, true);

    document.addEventListener('submit', (event) => {
      const form = event.target.closest('[data-form]');
      if (!form) return;
      event.preventDefault();
      if (form.dataset.form === 'checkout') {
        handleCheckout(form).catch((error) => {
          console.error(error);
          AT.ui.toast('Не удалось оформить заказ', 'error');
        });
        return;
      }
      if (form.dataset.form === 'contacts') {
        handleContact(form).catch((error) => {
          console.error(error);
          AT.ui.toast('Не удалось отправить сообщение', 'error');
        });
        return;
      }
      if (form.dataset.form === 'seller') {
        try {
          handleSeller(form);
        } catch (error) {
          console.error(error);
          AT.ui.toast('Не удалось посчитать', 'error');
        }
      }
    });
  }

  function init() {
    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
    }
    AT.store.init();
    AT.ui.init();
    bindGlobal();
    const skip = document.getElementById('skip-link');
    if (skip) {
      skip.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'instant' });
        if (main.querySelector('h1')) AT.ui.focusHeading();
        else main.focus();
      });
    }
    render();
  }

  window.addEventListener('hashchange', render);

  AT.app = {
    render,
    canVisit,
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
