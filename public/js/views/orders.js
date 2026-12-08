AT.views.orders = async function orders() {
  const u = AT.utils;
  const items = await AT.api.getOrders();

  const head = `<div class="page-head">
    <p class="kicker">История</p>
    <h1 class="page-title">Заказы</h1>
    <p class="page-sub">Заказы привязаны к этому браузеру. Оплата и доставка не подключены.</p>
  </div>`;

  if (items.length === 0) {
    return {
      title: 'Заказы: AvitoType',
      html: `<section class="page"><div class="wrap">${head}${AT.views.emptyState({
        title: 'Заказов пока нет',
        text: 'Оформите первый заказ из каталога, и он появится здесь.',
        href: '#/catalog',
        action: 'В каталог',
      })}</div></section>`,
    };
  }

  const cards = items.map((order) => {
    const cancelled = order.status === 'cancelled';
    const orderItems = order.items.map((item) => `<div class="order-card__item">
      <span>${u.escapeHtml(item.title)} · ${u.escapeHtml(item.size)}</span>
      <span>${u.formatPrice(item.price)}</span>
    </div>`).join('');
    const cancel = cancelled
      ? ''
      : `<button class="btn btn--danger btn--small" type="button" data-action="cancel-order" data-id="${order.id}">Отменить заказ</button>`;

    return `<article class="order-card">
      <div class="order-card__head">
        <span class="order-card__number">${u.escapeHtml(order.number)}</span>
        <span class="order-card__meta">${u.formatDate(order.createdAt)}</span>
        <span class="tag ${cancelled ? 'tag--danger' : 'tag--ok'}">${cancelled ? 'Отменён' : 'Принят'}</span>
      </div>
      <div class="order-card__items">${orderItems}</div>
      <div class="order-card__foot">
        <span class="order-card__total">${u.formatPrice(order.total)}</span>
        ${cancel}
      </div>
    </article>`;
  }).join('');

  return {
    title: 'Заказы: AvitoType',
    html: `<section class="page"><div class="wrap">${head}<div class="orders">${cards}</div></div></section>`,
  };
};
