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

  const hero = items.find((product) => product.status === 'available') || items[0];
  const available = items.filter((product) => product.status === 'available').length;
  const heroStatus = hero.status === 'sold' ? ' · продано' : '';
  const cards = items.slice(0, 4).map(AT.views.productCard).join('');
  const conditions = ['A', 'B', 'C'].map((code) => {
    const info = AT.views.conditionInfo(code);
    return `<div class="condition-row">
      <span class="condition-letter">${code}</span>
      <p><strong>${info.title}.</strong> ${info.text}.</p>
    </div>`;
  }).join('');

  return {
    title: 'AvitoType: архивный стритвир',
    html: `<section class="hero" aria-labelledby="home-title">
      <div class="wrap">
        <div class="hero__grid">
          <div class="hero__copy">
            <p class="kicker">Сезон 26SS</p>
            <h1 class="hero__title" id="home-title">Архивный <span>стритвир</span></h1>
            <p class="hero__text">Вещи в единственном экземпляре. Замеры и следы носки указаны в каждой карточке.</p>
            <form class="hero__search" id="home-search" role="search">
              <label class="sr-only" for="home-query">Поиск по каталогу</label>
              <div class="search">
                ${u.icon('search')}
                <input class="input" type="search" id="home-query" name="q" maxlength="80" placeholder="Например, бомбер">
              </div>
              <button class="btn btn--primary" type="submit">Найти</button>
            </form>
            <a class="text-link hero__browse" href="#/catalog?status=available">Смотреть в наличии <span aria-hidden="true">↗</span></a>
          </div>
          <a class="hero__media" href="#/product/${encodeURIComponent(hero.id)}">
            <img class="hero__image" src="${u.escapeHtml(hero.image)}" alt="" width="800" height="1000" fetchpriority="high" decoding="async">
            <span class="hero__tag">
              <span><small>В фокусе</small><b>${u.escapeHtml(hero.title)}</b></span>
              <span>${u.formatPrice(hero.price)}${heroStatus}</span>
            </span>
          </a>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="wrap">
        <div class="section-head">
          <div>
            <h2 class="section-title">Первый дроп</h2>
            <p class="section-sub">${items.length} ${u.plural(items.length, ['лот', 'лота', 'лотов'])} · ${available} в наличии</p>
          </div>
          <a class="section-link text-link" href="#/catalog">Весь каталог <span aria-hidden="true">↗</span></a>
        </div>
        <div class="drop-grid">${cards}</div>
      </div>
    </section>

    <section class="section">
      <div class="wrap">
        <div class="section-head">
          <div>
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
            <p class="info-note">Сайт рассчитывает стоимость доставки. Отправка заказов недоступна.</p>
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
    mount() {
      document.getElementById('home-search').addEventListener('submit', (event) => {
        event.preventDefault();
        const q = event.currentTarget.elements.q.value.trim();
        const query = q ? `?${new URLSearchParams({ q })}` : '';
        AT.app.navigate(`#/catalog${query}`);
      });
    },
  };
};
