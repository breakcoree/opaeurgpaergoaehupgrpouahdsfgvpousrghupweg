AT.views.success = async function success(orderId) {
  const u = AT.utils;
  const order = await AT.api.getOrder(orderId);
  const cancelled = order.status === 'cancelled';
  const deliveryLabels = {
    courier: 'Курьер',
    pvz: 'Пункт выдачи',
    pickup: 'Самовывоз',
  };
  const address = order.customer.address ? `, ${order.customer.address}` : '';
  const items = order.items.map((item) => `<div class="receipt__item">
    <span>${u.escapeHtml(item.title)} · ${u.escapeHtml(item.size)}</span>
    <span>${u.formatPrice(item.price)}</span>
  </div>`).join('');

  return {
    title: `Заказ ${order.number}: AvitoType`,
    html: `<section class="success">
      <div class="wrap">
        <div class="receipt">
          ${cancelled ? '' : `<div class="receipt__badge">${u.icon('check')}</div>`}
          <h1>${cancelled ? 'Заказ отменён' : 'Заказ принят'}</h1>
          <div class="receipt__head">
            <div>
              <p class="receipt__eyebrow">Номер заказа</p>
              <p class="receipt__number">${u.escapeHtml(order.number)}</p>
            </div>
            <div class="receipt__meta">
              ${u.formatDate(order.createdAt)}
              <br>
              <span class="tag ${cancelled ? 'tag--danger' : 'tag--ok'}">${cancelled ? 'Отменён' : 'Принят'}</span>
            </div>
          </div>

          <div class="receipt__items">${items}</div>

          <div class="receipt__details">
            <p>Получатель: ${u.escapeHtml(order.customer.name)}, ${u.escapeHtml(u.formatPhone(order.customer.phone))}</p>
            <p>Доставка: ${u.escapeHtml(deliveryLabels[order.delivery] || order.delivery)}${u.escapeHtml(address)}</p>
            <p>Город: ${u.escapeHtml(order.customer.city)}</p>
          </div>

          <div class="summary-row"><span>Товары</span><span>${u.formatPrice(order.subtotal)}</span></div>
          <div class="summary-row"><span>Доставка</span><span>${order.shipping === 0 ? 'бесплатно' : u.formatPrice(order.shipping)}</span></div>
          <div class="receipt__total"><span>Итого</span><span>${u.formatPrice(order.total)}</span></div>
          <p class="info-note">Заказ сохранён в разделе «Мои заказы». Оплата и доставка недоступны.</p>

          <div class="receipt__actions">
            <a class="btn btn--primary" href="#/orders">Мои заказы</a>
            <a class="btn btn--ghost" href="#/catalog">В каталог</a>
          </div>
        </div>
      </div>
    </section>`,
  };
};
