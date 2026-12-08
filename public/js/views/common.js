AT.views = AT.views || {};
AT.cache = AT.cache || { products: {} };

(function () {
  const u = AT.utils;

  const CONDITIONS = {
    A: { title: 'Отличное', text: 'Следов носки нет' },
    B: { title: 'Хорошее', text: 'Есть заметные следы носки' },
    C: { title: 'Рабочее', text: 'Есть явные дефекты' },
  };

  function conditionInfo(code) {
    return CONDITIONS[code] || { title: 'Не указано', text: 'Состояние не описано' };
  }

  function productCard(product) {
    const sold = product.status === 'sold';
    const favorite = AT.store.favorites.has(product.id);
    const inCart = AT.store.cart.has(product.id);
    const href = `#/product/${encodeURIComponent(product.id)}`;

    return `<article class="pcard${sold ? ' pcard--sold' : ''}">
      <div class="pcard__media">
        <a href="${href}" aria-label="${u.escapeHtml(product.title)}, открыть карточку">
          <img src="${u.escapeHtml(product.image)}" alt="${u.escapeHtml(product.alt)}" width="800" height="1000" loading="lazy" decoding="async">
        </a>
        ${sold ? '<span class="stamp">ПРОДАНО</span>' : ''}
        <button class="fav${favorite ? ' is-active' : ''}" type="button" data-action="toggle-fav" data-id="${u.escapeHtml(product.id)}" aria-pressed="${favorite}" aria-label="${favorite ? 'Убрать из избранного' : 'В избранное'}: ${u.escapeHtml(product.title)}">
          ${u.icon('heart')}
        </button>
      </div>
      <div class="pcard__body">
        <span class="pcard__code">${u.escapeHtml(product.code)}</span>
        <a class="pcard__title" href="${href}">${u.escapeHtml(product.title)}</a>
        <span class="pcard__meta">${u.escapeHtml(product.size)} · состояние ${u.escapeHtml(product.condition)}</span>
        <div class="pcard__foot">
          <span class="pcard__price">${u.formatPrice(product.price)}</span>
          <span class="tag ${sold ? 'tag--danger' : 'tag--ok'}">${sold ? 'Продано' : 'В наличии'}</span>
        </div>
        ${sold ? '' : `<button class="btn btn--ghost btn--small pcard__add" type="button" data-action="add-cart" data-id="${u.escapeHtml(product.id)}" ${inCart ? 'disabled' : ''}>${inCart ? 'В корзине' : 'В корзину'}</button>`}
      </div>
    </article>`;
  }

  function loading() {
    const cards = Array.from({ length: 3 }, () => (
      `<div class="skeleton-card" aria-hidden="true">
        <div class="skeleton skeleton--media"></div>
        <div class="skeleton skeleton--line"></div>
        <div class="skeleton skeleton--title"></div>
      </div>`
    )).join('');

    return `<div class="page">
      <div class="wrap loading-page" role="status" aria-live="polite">
        <span class="sr-only">Загрузка</span>
        <div class="loading-page__head" aria-hidden="true">
          <div class="skeleton skeleton--line"></div>
          <div class="skeleton skeleton--title"></div>
        </div>
        <div class="loading-page__grid">${cards}</div>
      </div>
    </div>`;
  }

  function errorState(error) {
    const message = error && error.message
      ? error.message
      : 'Проверьте соединение и попробуйте ещё раз.';
    return `<section class="page">
      <div class="wrap">
        <div class="error-state">
          <p class="kicker">Ошибка</p>
          <h1 class="page-title">Не удалось загрузить</h1>
          <p>${u.escapeHtml(message)}</p>
          <div class="error-state__actions">
            <button class="btn btn--primary" type="button" data-action="retry">Повторить</button>
            <a class="btn btn--ghost" href="#/catalog">В каталог</a>
          </div>
        </div>
      </div>
    </section>`;
  }

  function notFound() {
    return `<section class="page">
      <div class="wrap not-found">
        <div class="not-found__code" aria-hidden="true">404</div>
        <h1>Такого экрана нет</h1>
        <p>Возможно, ссылка устарела. Вернитесь в каталог или на главную.</p>
        <div class="not-found__actions">
          <a class="btn btn--primary" href="#/catalog">В каталог</a>
          <a class="btn btn--ghost" href="#/">На главную</a>
        </div>
      </div>
    </section>`;
  }

  function emptyState({ title, text, href, action }) {
    const actionHtml = href
      ? `<div class="empty-state__actions"><a class="btn btn--ghost" href="${u.escapeHtml(href)}">${u.escapeHtml(action)}</a></div>`
      : '';
    return `<div class="empty-state">
      <h2>${u.escapeHtml(title)}</h2>
      <p>${u.escapeHtml(text)}</p>
      ${actionHtml}
    </div>`;
  }

  AT.views.conditionInfo = conditionInfo;
  AT.views.productCard = productCard;
  AT.views.loading = loading;
  AT.views.errorState = errorState;
  AT.views.notFound = notFound;
  AT.views.emptyState = emptyState;
})();
