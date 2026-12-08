AT.views.home = async function home() {
  const u = AT.utils;
  const data = await AT.api.getProducts({ sort: 'new' });
  const items = data.items;
  AT.cache.products = Object.fromEntries(items.map((product) => [product.id, product]));

  if (items.length === 0) {
    return {
      title: 'AvitoType: архивный стритвир',
      html: `<section class="page"><div class="wrap"><div class="page-head"><p class="kicker">Дроп 001</p><h1 class="page-title">Склад пока пуст</h1><p class="page-sub">Следующий дроп появится здесь. Пока можно посмотреть, как устроен проект.</p></div>
        ${AT.views.emptyState({ title: 'Вещей нет', text: 'Загляните позже или откройте страницу о проекте.', href: '#/about', action: 'О проекте' })}
      </div></section>`,
    };
  }

  const hero = items[0];
  const available = items.filter((product) => product.status === 'available').length;
  const sold = items.length - available;
  const heroStatus = hero.status === 'sold' ? ' · продано' : '';
  const cards = items.map(AT.views.productCard).join('');
  const conditions = ['A', 'B', 'C'].map((code) => {
    const info = AT.views.conditionInfo(code);
    return `<div class="condition-row">
      <span class="condition-letter">${code}</span>
      <p><strong>${info.title}.</strong> ${info.text}.</p>
    </div>`;
  }).join('');

  return {
    title: 'AvitoType: архивный стритвир',
    html: `<section class="hero">
      <div class="wrap hero__grid">
        <div class="hero__copy">
          <p class="kicker">Дроп 001 / 26SS</p>
          <h1 class="hero__title"><span>Архив,</span> <span>который</span> <span>не вернётся</span></h1>
          <p class="hero__text">Вещи первого дропа. Один экземпляр каждой. Состояние, дефекты и замеры указаны честно, без обещаний «как новое».</p>
          <div class="hero__actions">
            <a class="btn btn--primary" href="#/catalog">Смотреть дроп</a>
            <a class="btn btn--ghost" href="#/about">Как мы проверяем</a>
          </div>
          <div class="hero__meta">
            <span><strong>${items.length}</strong> лотов</span>
            <span><strong>${available}</strong> в наличии</span>
            <span>дроп 001 / 26ss</span>
          </div>
        </div>
        <div class="hero__media">
          <img class="hero__image" src="${u.escapeHtml(hero.image)}" alt="${u.escapeHtml(hero.alt)}" width="800" height="1000" fetchpriority="high" decoding="async">
          <span class="hero__vertical">26SS / archive</span>
          <span class="hero__tag"><b>${u.escapeHtml(hero.code)}</b>${u.formatPrice(hero.price)}${heroStatus}</span>
        </div>
      </div>
    </section>

    <section class="manifest-band" aria-label="Состав дропа">
      <div class="wrap manifest-band__inner">
        <div class="manifest-band__stat">
          <span class="manifest-band__num">${items.length}</span>
          <span class="manifest-band__label">лотов в дропе</span>
        </div>
        <div class="manifest-band__stat">
          <span class="manifest-band__num">${available}</span>
          <span class="manifest-band__label">в наличии</span>
        </div>
        <div class="manifest-band__stat">
          <span class="manifest-band__num">${sold}</span>
          <span class="manifest-band__label">продано</span>
        </div>
        <p class="manifest-band__note">Один экземпляр каждой вещи. Состояние, дефекты и замеры проверены вручную.</p>
      </div>
    </section>

    <section class="section">
      <div class="wrap">
        <div class="section-head">
          <div>
            <p class="kicker">Дроп 001</p>
            <h2 class="section-title">Свежий дроп</h2>
          </div>
          <a class="section-link text-link" href="#/catalog">Весь каталог</a>
        </div>
        <div class="drop-grid">${cards}</div>
      </div>
    </section>

    <section class="section">
      <div class="wrap">
        <div class="section-head">
          <div>
            <p class="kicker">Правила склада</p>
            <h2 class="section-title">Что значит состояние</h2>
          </div>
        </div>
        <div class="rules__grid">
          <div class="rules__block">
            <h3 class="rules__title">Состояние</h3>
            ${conditions}
          </div>
          <div class="rules__block">
            <h3 class="rules__title">Доставка</h3>
            <div class="delivery-list">
              <p><strong>Курьер</strong> 500 ₽, бесплатно от 10 000 ₽</p>
              <p><strong>Пункт выдачи</strong> 300 ₽</p>
              <p><strong>Самовывоз</strong> бесплатно, адрес склада подтвердим в переписке</p>
            </div>
            <p class="demo-note">Демо-проект: оплата и доставка не подключены.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="wrap seller-band">
      <div>
        <p class="kicker">Продавцу</p>
        <h2>Посчитать выручку</h2>
        <p>Сколько вещей ушло со склада и на какую сумму. Без таблиц и калькулятора в телефоне.</p>
      </div>
      <a class="btn btn--ghost" href="#/seller">Открыть калькулятор</a>
    </section>`,
  };
};
