(function () {
  const { escapeHtml: esc, formatPrice, formatDate } = AT.utils;
  const roles = { buyer: 'Покупатель', seller: 'Владелец сайта', admin: 'Администратор' };
  const sections = [
    ['/seller', 'Мои продажи'],
    ['/admin', 'Админ-панель'],
    ['/orders', 'Мои заказы'],
    ['/cart', 'Моя корзина'],
  ];

  function page(title, content, mount) {
    return {
      title: title + ': AvitoType',
      html: `<section class="page"><div class="wrap">
        <div class="page-head"><h1 class="page-title">${title}</h1></div>
        ${content}
      </div></section>`,
      mount,
    };
  }

  function accountDestination(role) {
    return { buyer: '/orders', seller: '/seller', admin: '/admin' }[role];
  }

  function bindForm(selector, action) {
    const form = document.querySelector(selector);
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const submit = event.submitter || form.querySelector('button');
      if (submit.disabled) return;
      const alert = form.querySelector('[role="alert"]');
      alert.hidden = true;
      submit.disabled = true;
      try {
        await action(Object.fromEntries(new FormData(form)));
      } catch (error) {
        alert.textContent = error.message;
        alert.hidden = false;
      } finally {
        submit.disabled = false;
      }
    });
  }

  function alertBox() {
    return '<p class="form-alert" role="alert" hidden></p>';
  }

  AT.views.access = function (role, user, path) {
    const state = user
      ? { title: 'Нет доступа', text: 'Требуемая роль — «' + roles[role] + '».',
        href: '#/account', action: 'Мой аккаунт' }
      : { title: 'Войдите в аккаунт', text: 'Требуемая роль — «' + roles[role] + '».',
        href: '#/account?next=' + encodeURIComponent(path), action: 'Войти или зарегистрироваться' };
    if (role === 'seller') {
      state.text = 'Продажи доступны только владельцу сайта.';
      if (!user) state.action = 'Войти как владелец';
    } else if (role === 'admin') {
      state.text = 'Панель доступна владельцу сайта и администраторам.';
      if (!user) state.action = 'Войти';
    }
    return page(state.title, AT.views.emptyState(state));
  };

  AT.views.account = function () {
    const user = AT.store.user;
    if (user) {
      const primary = accountDestination(user.role);
      const links = sections
        .filter(([path]) => AT.app.canVisit(user, path))
        .map(([path, label]) => `<a class="btn ${path === primary ? 'btn--primary' : 'btn--ghost'}" href="#${path}">${label}</a>`)
        .join('');
      return page('Мой аккаунт', `<div class="checkout-summary account-profile">
        <div class="account-profile__identity">
          <p class="account-profile__login">${esc(user.email)}</p>
          <p><span class="sr-only">Ранг</span><span class="account-rank account-rank--${esc(user.role)}">${roles[user.role]}</span></p>
        </div>
        <nav class="account-profile__sections" aria-label="Разделы аккаунта">${links}</nav>
        <form id="logout-form">${alertBox()}<button class="btn btn--ghost" type="submit">Выйти</button></form>
      </div>`, () => bindForm('#logout-form', async () => {
        await AT.api.request('/api/auth/logout', { method: 'POST' });
        AT.store.setAccount(null);
        AT.app.render();
      }));
    }

    const params = new URLSearchParams(location.hash.split('?')[1] || '');
    const registering = params.get('mode') === 'register';
    const next = params.get('next');
    const toggle = new URLSearchParams();
    if (next) toggle.set('next', next);
    if (!registering) toggle.set('mode', 'register');
    const title = registering ? 'Регистрация' : 'Вход';
    return page(title, `<form class="checkout-summary" id="auth-form">
      <label class="field"><span class="field__label">${registering ? 'Email' : 'Email или логин'}</span>
        <input class="input" type="${registering ? 'email' : 'text'}" name="email" autocomplete="username" required maxlength="254">
      </label>
      <label class="field"><span class="field__label">Пароль</span>
        <input class="input" type="password" name="password" autocomplete="${registering ? 'new-password' : 'current-password'}" required ${registering ? 'minlength="8"' : ''} maxlength="128">
        ${registering ? '<span class="field__hint">От 8 до 128 символов</span>' : ''}
      </label>
      ${alertBox()}
      <button class="btn btn--primary" type="submit">${registering ? 'Создать аккаунт' : 'Войти'}</button>
      <a href="#/account?${esc(toggle.toString())}">${registering ? 'Уже есть аккаунт? Войти' : 'Создать аккаунт'}</a>
    </form>`, () => bindForm('#auth-form', async (body) => {
      const { user: account } = await AT.api.request('/api/auth/' + (registering ? 'register' : 'login'), {
        method: 'POST', body,
      });
      const destination = AT.app.canVisit(account, next) ? next : accountDestination(account.role);
      AT.app.navigate('#' + destination);
    }));
  };

  function orderStatus(status) {
    return status === 'cancelled' ? 'Отменён' : 'Активен';
  }

  function card(title, details) {
    return `<article class="order-card"><h3>${title}</h3>${details}</article>`;
  }

  function categoryOptions(selected) {
    return Object.entries({
      outerwear: 'Верхняя одежда', knitwear: 'Трикотаж', bottoms: 'Брюки и джинсы',
      shoes: 'Обувь', accessories: 'Аксессуары',
    }).map(([id, label]) => `<option value="${id}"${id === selected ? ' selected' : ''}>${label}</option>`).join('');
  }

  AT.views.sellerDashboard = async function () {
    const { products, sales } = await AT.api.request('/api/seller');
    const listings = products.map((product) => card(
      `<a href="#/product/${encodeURIComponent(product.id)}">${esc(product.title)}</a>`,
      `<p>${formatPrice(product.price)} · ${product.status === 'sold' ? 'Продано' : 'В наличии'}</p>
      <a class="btn btn--ghost btn--small" href="#/seller/products/${encodeURIComponent(product.id)}/edit">Редактировать</a>`,
    ));
    const saleCards = sales.map((sale) => card(
      esc(sale.title),
      `<p>${esc(sale.number)} · ${formatDate(sale.createdAt)} · ${formatPrice(sale.price)} · ${orderStatus(sale.status)}</p>`,
    ));
    return page('Мои продажи', `<div class="checkout-layout">
      <div class="checkout-summary">
        <h2 class="form-section__title">Продажи</h2>
        ${saleCards.join('') || '<p>Продаж пока нет.</p>'}
        <h2 class="form-section__title">Мои объявления</h2>
        ${listings.join('') || '<p>Объявлений пока нет.</p>'}
        <a href="#/seller/calculator">Калькулятор продавца</a>
      </div>
      ${listingForm()}
    </div>`, () => bindListingForm());
  };

  function listingForm(product) {
    return `<form class="checkout-summary listing-form" id="listing-form">
      <h2 class="form-section__title">${product ? 'Данные объявления' : 'Новое объявление'}</h2>
      <label class="field"><span class="field__label">Название</span><input class="input" name="title" minlength="2" maxlength="80" value="${esc(product?.title)}" required></label>
      <label class="field"><span class="field__label">Категория</span><select class="select" name="category">${categoryOptions(product?.category)}</select></label>
      <label class="field"><span class="field__label">Размер</span><input class="input" name="size" maxlength="10" value="${esc(product?.size)}" required></label>
      <label class="field"><span class="field__label">Состояние</span><select class="select" name="condition">
        ${['A', 'B', 'C'].map((value) => `<option value="${value}"${product?.condition === value ? ' selected' : ''}>${value}</option>`).join('')}</select></label>
      <label class="field"><span class="field__label">Цена в ₽</span><input class="input" name="price" type="number" min="1" max="10000000" value="${esc(product?.price)}" required></label>
      <label class="field"><span class="field__label">Описание</span><textarea class="textarea" name="description" minlength="2" maxlength="1000" required>${esc(product?.description)}</textarea></label>
      <label class="field"><span class="field__label">Дефекты</span>
        <textarea class="textarea" name="defects" rows="3" maxlength="3219" aria-describedby="listing-defects-hint">${esc(product?.defects.join('\n'))}</textarea>
        <span class="field__hint" id="listing-defects-hint">Один дефект на строку. До 20 строк, до 160 символов в каждой. Если дефектов нет, оставьте поле пустым.</span>
      </label>
      <label class="field"><span class="field__label">Фото товара</span>
        <input class="input" name="photo" type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp">
        <span class="field__hint">JPEG, PNG или WebP, до 3 МБ</span>
      </label>
      ${alertBox()}
      <button class="btn btn--primary" type="submit">${product ? 'Сохранить изменения' : 'Опубликовать'}</button>
    </form>`;
  }

  function fileData(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.addEventListener('load', () => resolve(reader.result));
      reader.addEventListener('error', () => reject(new Error('Не удалось прочитать фото')));
      reader.readAsDataURL(file);
    });
  }

  function bindListingForm(product) {
    bindForm('#listing-form', async ({ photo, defects, description, ...fields }) => {
      const body = {
        ...fields,
        price: Number(fields.price),
        description: product && description.trim() === product.description.trim() ? undefined : description,
        defects: defects.split(/\r?\n/).map((line) => line.trim()).filter(Boolean),
      };
      if (photo.size) {
        if (photo.size > 3 * 1024 * 1024) throw new Error('Фото должно быть до 3 МБ');
        body.photo = await fileData(photo);
      }
      const path = '/api/seller/products' + (product ? '/' + encodeURIComponent(product.id) : '');
      const { product: saved } = await AT.api.request(path, { method: product ? 'PUT' : 'POST', body });
      AT.cache.products[saved.id] = saved;
      AT.ui.toast(product ? 'Объявление обновлено' : 'Объявление опубликовано', 'success');
      if (product) AT.app.navigate('#/seller');
      else await AT.app.render();
    });
  }

  AT.views.sellerEdit = async function (id) {
    const product = await AT.api.getProduct(id);
    return page('Редактирование объявления', `<div class="checkout-layout">
      ${listingForm(product)}
      <aside class="checkout-summary">
        <h2 class="form-section__title">Текущее фото</h2>
        <img class="listing-current-photo" src="${esc(product.image)}" alt="${esc(product.alt)}">
        <a class="btn btn--ghost" href="#/product/${encodeURIComponent(id)}">Открыть товар</a>
        <a class="btn btn--ghost" href="#/seller">К моим объявлениям</a>
        <button class="btn btn--danger" type="button" id="remove-listing">Удалить товар</button>
      </aside>
    </div>`, () => {
      bindListingForm(product);
      const button = document.getElementById('remove-listing');
      button.addEventListener('click', async () => {
        if (button.disabled || !window.confirm('Удалить «' + product.title + '» из каталога? История заказов сохранится.')) {
          return;
        }
        button.disabled = true;
        try {
          await AT.api.request('/api/seller/products/' + encodeURIComponent(id), { method: 'DELETE' });
          delete AT.cache.products[id];
          AT.ui.toast('Товар удалён из каталога', 'success');
          if (button.isConnected) AT.app.navigate('#/seller');
        } catch (error) {
          AT.ui.toast(error.message, 'error');
          button.disabled = false;
        }
      });
    });
  };

  function adminOrderCard(order) {
    const cancelled = order.status === 'cancelled';
    return `<article class="order-card admin-order" data-admin-order data-buyer="${esc(order.userId || 'unlinked')}" data-status="${esc(order.status)}">
      <div class="order-card__head">
        <h3 class="order-card__number">${esc(order.number)}</h3>
        <time class="order-card__meta" datetime="${esc(order.createdAt)}">${formatDate(order.createdAt)}</time>
        <span class="tag ${cancelled ? 'tag--danger' : 'tag--ok'}">${orderStatus(order.status)}</span>
      </div>
      <p class="admin-order__buyer">${esc(order.email || 'Заказ без аккаунта')}</p>
      <details class="admin-order__details" data-order-details="${order.id}">
        <summary>Состав заказа</summary>
        <div class="admin-order__content" aria-live="polite"></div>
      </details>
      <div class="order-card__foot">
        <span class="order-card__total">${formatPrice(order.total)}</span>
        ${cancelled ? '' : `<button class="btn btn--danger btn--small" type="button" data-admin-cancel="${order.id}">Отменить заказ</button>`}
      </div>
    </article>`;
  }

  function orderDetails({ items, delivery, subtotal, shipping, total }) {
    const deliveryLabels = { courier: 'Курьер', pvz: 'Пункт выдачи', pickup: 'Самовывоз' };
    return `<div class="order-card__items">
      ${items.map((item) => `<div class="order-card__item">
        <span>${esc(item.title)} · ${esc(item.size)}</span><span>${formatPrice(item.price)}</span>
      </div>`).join('')}
    </div>
    <div class="summary-row"><span>Товары</span><span>${formatPrice(subtotal)}</span></div>
    <div class="summary-row"><span>${deliveryLabels[delivery] || 'Доставка'}</span><span>${formatPrice(shipping)}</span></div>
    <div class="summary-row"><strong>Итого</strong><strong>${formatPrice(total)}</strong></div>`;
  }

  function mountAdmin() {
    const section = document.getElementById('admin-order-history');
    const buyer = document.getElementById('admin-buyer-filter');
    const status = document.getElementById('admin-status-filter');
    const count = document.getElementById('admin-order-count');
    const empty = document.getElementById('admin-orders-empty');
    const cards = [...section.querySelectorAll('[data-admin-order]')];
    const query = new URLSearchParams(location.hash.split('?')[1] || '');
    buyer.value = query.get('buyer') || '';
    status.value = query.get('status') || '';

    function filterOrders() {
      let visible = 0;
      for (const card of cards) {
        card.hidden = Boolean(
          (buyer.value && card.dataset.buyer !== buyer.value) ||
          (status.value && card.dataset.status !== status.value),
        );
        if (!card.hidden) visible++;
      }
      count.textContent = `Показано ${visible} из ${cards.length}`;
      empty.hidden = visible > 0;
      const params = new URLSearchParams();
      if (buyer.value) params.set('buyer', buyer.value);
      if (status.value) params.set('status', status.value);
      history.replaceState(history.state, '', params.size ? `#/admin?${params}` : '#/admin');
    }

    filterOrders();
    buyer.addEventListener('change', filterOrders);
    status.addEventListener('change', filterOrders);

    section.addEventListener('toggle', async (event) => {
      const details = event.target;
      if (!details.matches('[data-order-details]') || !details.open || details.dataset.state) return;
      const content = details.querySelector('.admin-order__content');
      details.dataset.state = 'loading';
      content.textContent = 'Загрузка состава заказа…';
      try {
        const data = await AT.api.request('/api/admin/orders/' + details.dataset.orderDetails);
        content.innerHTML = orderDetails(data);
        details.dataset.state = 'ready';
      } catch (error) {
        content.textContent = error.message + '. Закройте и снова откройте состав заказа.';
        delete details.dataset.state;
      }
    }, true);

    section.addEventListener('click', async (event) => {
      const button = event.target.closest('[data-admin-cancel]');
      if (!button || button.disabled || !window.confirm('Отменить заказ?')) return;
      button.disabled = true;
      try {
        await AT.api.request('/api/admin/orders/' + button.dataset.adminCancel + '/cancel', { method: 'PATCH' });
        AT.ui.toast('Заказ отменён', 'success');
        if (button.isConnected) await AT.app.render();
      } catch (error) {
        AT.ui.toast(error.message, 'error');
      } finally {
        button.disabled = false;
      }
    });
  }

  AT.views.admin = async function () {
    const { users, orders } = await AT.api.request('/api/admin');
    const userList = users.map(({ email, role }) => `<li>${esc(email)} · ${roles[role]}</li>`).join('');
    const buyers = new Set(orders.map((order) => order.userId));
    const buyerOptions = users
      .filter(({ id }) => buyers.has(id))
      .map(({ id, email }) => `<option value="${esc(id)}">${esc(email)}</option>`)
      .join('');
    return page('Админ-панель', `<div class="checkout-layout">
      <section class="checkout-summary admin-history" id="admin-order-history">
        <h2 class="form-section__title">История заказов</h2>
        <div class="admin-history__filters">
          <label class="field"><span class="field__label">Покупатель</span>
            <select class="select" id="admin-buyer-filter">
              <option value="">Все покупатели</option>
              ${buyerOptions}
              ${buyers.has(null) ? '<option value="unlinked">Заказы без аккаунта</option>' : ''}
            </select>
          </label>
          <label class="field"><span class="field__label">Статус</span>
            <select class="select" id="admin-status-filter">
              <option value="">Все статусы</option>
              <option value="new">Активные</option>
              <option value="cancelled">Отменённые</option>
            </select>
          </label>
        </div>
        <p class="note" id="admin-order-count" role="status"></p>
        <div class="admin-history__orders">${orders.map(adminOrderCard).join('')}</div>
        <p id="admin-orders-empty" hidden>${orders.length ? 'По этим фильтрам заказов нет.' : 'Заказов пока нет.'}</p>
      </section>
      <section class="checkout-summary admin-users"><h2 class="form-section__title">Пользователи</h2>
        <ul>${userList}</ul>
      </section>
    </div>`, mountAdmin);
  };
})();
