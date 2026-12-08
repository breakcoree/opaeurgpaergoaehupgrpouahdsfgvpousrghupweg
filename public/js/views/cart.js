AT.views.cart = function cart() {
  const u = AT.utils;
  const items = AT.store.cart.items();
  const count = items.length;

  const head = `<div class="page-head">
    <p class="kicker">Заказ</p>
    <h1 class="page-title">Корзина</h1>
    <p class="page-sub">${count > 0 ? `${count} ${u.plural(count, ['вещь', 'вещи', 'вещей'])} ждут оформления.` : 'Пока здесь пусто.'}</p>
  </div>`;

  if (count === 0) {
    return {
      title: 'Корзина: AvitoType',
      html: `<section class="page"><div class="wrap">${head}${AT.views.emptyState({
        title: 'Корзина пуста',
        text: 'Добавьте вещь из каталога, и она появится здесь.',
        href: '#/catalog',
        action: 'В каталог',
      })}</div></section>`,
    };
  }

  const rows = items.map((item) => `<div class="cart-row">
    <img class="cart-row__media" src="${u.escapeHtml(item.image)}" alt="${u.escapeHtml(item.alt)}" width="88" height="110" loading="lazy" decoding="async">
    <div>
      <a class="cart-row__title" href="#/product/${encodeURIComponent(item.productId)}">${u.escapeHtml(item.title)}</a>
      <p class="cart-row__meta">${u.escapeHtml(item.code)} · размер ${u.escapeHtml(item.size)} · состояние ${u.escapeHtml(item.condition)}</p>
      <button class="btn btn--ghost btn--small cart-row__remove" type="button" data-action="remove-cart" data-id="${u.escapeHtml(item.productId)}">Убрать</button>
    </div>
    <span class="cart-row__price">${u.formatPrice(item.price)}</span>
  </div>`).join('');

  const subtotal = AT.store.cart.subtotal();

  return {
    title: 'Корзина: AvitoType',
    html: `<section class="page">
      <div class="wrap">
        ${head}
        <div class="cart-layout">
          <div class="cart-list">${rows}</div>
          <aside class="cart-summary" aria-label="Сумма заказа">
            <div class="summary-row summary-row--total"><span>Сумма товаров</span><span>${u.formatPrice(subtotal)}</span></div>
            <div class="summary-row"><span>Доставка</span><span>На оформлении</span></div>
            <p class="summary-note">Доставка и итог считаются на следующем шаге.</p>
            <a class="btn btn--primary" href="#/checkout">Оформить заказ</a>
            <a class="link-muted" href="#/catalog">Продолжить покупки</a>
          </aside>
        </div>
      </div>
    </section>`,
  };
};
