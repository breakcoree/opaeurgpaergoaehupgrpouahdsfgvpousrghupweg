AT.views.product = async function product(id) {
  const u = AT.utils;
  const item = await AT.api.getProduct(id);
  AT.cache.products[item.id] = item;

  const sold = item.status === 'sold';
  const favorite = AT.store.favorites.has(item.id);
  const inCart = AT.store.cart.has(item.id);
  const condition = AT.views.conditionInfo(item.condition);
  const defects = item.defects.length
    ? `<ul>${item.defects.map((defect) => `<li>${u.escapeHtml(defect)}</li>`).join('')}</ul>`
    : '<p class="note">Дефектов нет.</p>';
  const measurements = item.measurements.length
    ? `<table class="measurements"><tbody>${item.measurements.map((row) => (
        `<tr><th scope="row">${u.escapeHtml(row.label)}</th><td>${u.escapeHtml(row.value)}</td></tr>`
      )).join('')}</tbody></table>`
    : '<p class="note">Замеры не указаны.</p>';

  const addButton = sold
    ? '<button class="btn btn--primary" type="button" disabled>Продано</button>'
    : `<button class="btn btn--primary" type="button" data-action="add-cart" data-id="${u.escapeHtml(item.id)}" ${inCart ? 'disabled' : ''}>${inCart ? 'В корзине' : 'В корзину'}</button>`;

  return {
    title: `${item.title}: AvitoType`,
    html: `<section class="page">
      <div class="wrap">
        <div class="product">
          <div class="product__media">
            <img src="${u.escapeHtml(item.image)}" alt="${u.escapeHtml(item.alt)}" width="800" height="1000" fetchpriority="high" decoding="async">
            ${sold ? '<span class="stamp">ПРОДАНО</span>' : ''}
          </div>

          <div class="product__info">
            <a class="link-muted product__back" href="#/catalog">Назад в каталог</a>
            <p class="product__code">${u.escapeHtml(item.code)} · ${u.escapeHtml(item.drop)}</p>
            <h1 class="product__title">${u.escapeHtml(item.title)}</h1>
            <p class="product__price">${u.formatPrice(item.price)}</p>
            <p class="product__status"><span class="tag ${sold ? 'tag--danger' : 'tag--ok'}">${sold ? 'Продано' : 'В наличии'}</span></p>
            <p class="product__desc">${u.escapeHtml(item.description)}</p>

            <div class="inventory">
              <div class="inventory__row"><span>Размер</span><span>${u.escapeHtml(item.size)}</span></div>
              <div class="inventory__row"><span>Состояние</span><span><strong>${u.escapeHtml(item.condition)}</strong> · ${u.escapeHtml(condition.title)}</span></div>
              <div class="inventory__row"><span>Дроп</span><span>${u.escapeHtml(item.drop)}</span></div>
            </div>
            <p class="note">${u.escapeHtml(condition.text)}.</p>

            <div class="defects">
              <h2>Дефекты</h2>
              ${defects}
            </div>

            <div class="measurements-wrap">
              <h2>Замеры</h2>
              ${measurements}
            </div>

            <div class="product__actions">
              ${addButton}
              <button class="btn btn--ghost btn--favorite${favorite ? ' is-active' : ''}" type="button" data-action="toggle-fav" data-id="${u.escapeHtml(item.id)}" aria-pressed="${favorite}" aria-label="${favorite ? 'Убрать из избранного' : 'В избранное'}: ${u.escapeHtml(item.title)}">
                ${u.icon('heart')}
                ${favorite ? 'В избранном' : 'В избранное'}
              </button>
            </div>

            <p class="demo-note product__note">Демо-проект: оплата и доставка не подключены. Замеры и дефекты восстановлены по фото.</p>
          </div>
        </div>
      </div>
    </section>`,
  };
};
