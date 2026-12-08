AT.views.catalog = (function () {
  const state = {
    q: '',
    category: '',
    size: '',
    condition: '',
    status: '',
    sort: 'new',
  };
  let loadToken = 0;

  function chip(name, value, label) {
    const active = state[name] === value ? 'checked' : '';
    return `<label class="chip">
      <input type="radio" name="${name}" value="${value}" ${active} data-filter="${name}">
      <span>${label}</span>
    </label>`;
  }

  function group(name, title, options) {
    return `<fieldset class="filter-group">
      <legend>${title}</legend>
      <div class="chips">${options.map(([value, label]) => chip(name, value, label)).join('')}</div>
    </fieldset>`;
  }

  function sortOptions() {
    const options = [
      ['new', 'Сначала новые'],
      ['price-asc', 'Сначала дешёвые'],
      ['price-desc', 'Сначала дорогие'],
    ];
    return options
      .map(([value, label]) => `<option value="${value}" ${state.sort === value ? 'selected' : ''}>${label}</option>`)
      .join('');
  }

  function resultsHtml(data) {
    const u = AT.utils;
    const count = data.total;
    const countText = `${count} ${u.plural(count, ['позиция', 'позиции', 'позиций'])}`;
    const cards = data.items.map(AT.views.productCard).join('');

    const body = count === 0
      ? `<div class="empty-state">
          <h2>Под фильтры ничего не подошло</h2>
          <p>Попробуйте изменить запрос или сбросить фильтры.</p>
          <div class="empty-state__actions">
            <button class="btn btn--ghost" type="button" data-filters-reset>Сбросить фильтры</button>
          </div>
        </div>`
      : `<div class="catalog__grid">${cards}</div>`;

    return `<p class="catalog__count" id="catalog-count" role="status">Найдено: ${countText}</p>${body}`;
  }

  function loadingHtml() {
    const cards = Array.from({ length: 3 }, () => (
      `<div class="skeleton-card" aria-hidden="true">
        <div class="skeleton skeleton--media"></div>
        <div class="skeleton skeleton--line"></div>
        <div class="skeleton skeleton--title"></div>
      </div>`
    )).join('');
    return `<p class="catalog__count" role="status">Загрузка каталога...</p><div class="catalog__grid">${cards}</div>`;
  }

  function errorHtml(error) {
    return `<div class="error-state" role="alert">
      <h2>Не удалось загрузить каталог</h2>
      <p>${AT.utils.escapeHtml(error.message)}</p>
      <div class="error-state__actions">
        <button class="btn btn--primary" type="button" data-catalog-retry>Повторить</button>
      </div>
    </div>`;
  }

  function shell(results) {
    const u = AT.utils;
    return `<section class="page">
      <div class="wrap">
        <div class="page-head">
          <p class="kicker">Дроп 001 / 26SS</p>
          <h1 class="page-title">Каталог</h1>
          <p class="page-sub">Позиции первого дропа. Поиск и фильтры работают по серверу, наличие обновляется после заказов.</p>
        </div>

        <div class="catalog__bar">
          <div class="catalog__search">
            <label class="field__label" for="catalog-search">Поиск по каталогу</label>
            <div class="search">
              ${u.icon('search')}
              <input class="input" id="catalog-search" type="search" placeholder="Название или описание" value="${u.escapeHtml(state.q)}" autocomplete="off">
            </div>
          </div>
          <div class="sort">
            <label class="field__label" for="catalog-sort">Сортировка</label>
            <select class="select" id="catalog-sort">${sortOptions()}</select>
          </div>
        </div>

        <div class="catalog">
          <aside class="filters" id="catalog-filters" data-open="false">
            <div class="filters__head">
              <h2 class="filters__title">Фильтры</h2>
              <button class="btn btn--ghost btn--small filter-toggle" type="button" data-filters-toggle aria-expanded="false" aria-controls="filters-body">Показать</button>
            </div>
            <div class="filters__body" id="filters-body">
              ${group('category', 'Категория', [['', 'Все'], ['outerwear', 'Верх'], ['knitwear', 'Трикотаж'], ['bottoms', 'Низ'], ['shoes', 'Обувь'], ['accessories', 'Аксессуары']])}
              ${group('size', 'Размер', [['', 'Все'], ['M', 'M'], ['L', 'L'], ['32', '32'], ['43', '43'], ['OS', 'OS']])}
              ${group('condition', 'Состояние', [['', 'Все'], ['A', 'A'], ['B', 'B'], ['C', 'C']])}
              ${group('status', 'Наличие', [['', 'Все'], ['available', 'В наличии'], ['sold', 'Продано']])}
              <button class="btn btn--ghost btn--small filters__reset" type="button" data-filters-reset>Сбросить фильтры</button>
            </div>
          </aside>

          <div class="catalog__results" id="catalog-results">${results}</div>
        </div>
      </div>
    </section>`;
  }

  async function load() {
    const token = ++loadToken;
    const results = document.getElementById('catalog-results');
    if (!results) return;
    results.innerHTML = loadingHtml();
    try {
      const data = await AT.api.getProducts({ ...state });
      if (token !== loadToken) return;
      AT.cache.products = {
        ...AT.cache.products,
        ...Object.fromEntries(data.items.map((product) => [product.id, product])),
      };
      results.innerHTML = resultsHtml(data);
    } catch (error) {
      if (token !== loadToken) return;
      results.innerHTML = errorHtml(error);
    }
  }

  function resetFilters() {
    state.q = '';
    state.category = '';
    state.size = '';
    state.condition = '';
    state.status = '';
    state.sort = 'new';
    AT.app.render();
  }

  function mount() {
    const search = document.getElementById('catalog-search');
    const sort = document.getElementById('catalog-sort');
    const filters = document.getElementById('catalog-filters');
    const results = document.getElementById('catalog-results');

    if (search) {
      search.addEventListener(
        'input',
        AT.utils.debounce(() => {
          state.q = search.value.trim();
          load();
        }, 250),
      );
    }

    if (sort) {
      sort.addEventListener('change', () => {
        state.sort = sort.value;
        load();
      });
    }

    if (filters) {
      filters.addEventListener('change', (event) => {
        const input = event.target.closest('[data-filter]');
        if (!input) return;
        state[input.dataset.filter] = input.value;
        load();
      });

      filters.addEventListener('click', (event) => {
        const toggle = event.target.closest('[data-filters-toggle]');
        if (toggle) {
          const open = filters.dataset.open !== 'true';
          filters.dataset.open = String(open);
          toggle.setAttribute('aria-expanded', String(open));
          toggle.textContent = open ? 'Скрыть' : 'Показать';
          return;
        }
        if (event.target.closest('[data-filters-reset]')) {
          resetFilters();
        }
      });
    }

    if (results) {
      results.addEventListener('click', async (event) => {
        if (event.target.closest('[data-catalog-retry]')) {
          await load();
          const search = document.getElementById('catalog-search');
          if (search) search.focus();
          return;
        }
        if (event.target.closest('[data-filters-reset]')) {
          resetFilters();
        }
      });
    }
  }

  return async function catalog() {
    const data = await AT.api.getProducts({ ...state });
    AT.cache.products = {
      ...AT.cache.products,
      ...Object.fromEntries(data.items.map((product) => [product.id, product])),
    };
    return {
      title: 'Каталог: AvitoType',
      html: shell(resultsHtml(data)),
      mount,
    };
  };
})();
