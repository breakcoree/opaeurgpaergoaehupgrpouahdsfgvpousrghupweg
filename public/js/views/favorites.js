AT.views.favorites = async function favorites() {
  const u = AT.utils;
  const data = await AT.api.getProducts({});
  AT.cache.products = {
    ...AT.cache.products,
    ...Object.fromEntries(data.items.map((product) => [product.id, product])),
  };

  const ids = AT.store.favorites.ids();
  const items = data.items.filter((product) => ids.includes(product.id));
  const countText = `${items.length} ${u.plural(items.length, ['позиция', 'позиции', 'позиций'])}`;

  const head = `<div class="page-head">
    <p class="kicker">Список</p>
    <h1 class="page-title">Избранное</h1>
    <p class="page-sub">${items.length > 0 ? `Отложено: ${countText}.` : 'Здесь появятся вещи, которые вы отметили сердечком.'}</p>
  </div>`;

  const body = items.length === 0
    ? AT.views.emptyState({
        title: 'Ооо... а сердечек-то нееет 0__o',
        text: 'Загляни в каталоог и тыкни сердечко, если чё-нибуть приглянулось ^_^',
        href: '#/catalog',
        action: 'В каталог',
      })
    : `<div class="drop-grid">${items.map(AT.views.productCard).join('')}</div>`;

  return {
    title: 'Избранное: AvitoType',
    html: `<section class="page"><div class="wrap">${head}${body}</div></section>`,
  };
};
