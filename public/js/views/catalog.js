AT.views.catalog = (function () {
  const defaults = {
    q: '',
    category: '',
    size: '',
    condition: '',
    status: '',
    sort: 'new',
  };
  const filtersByName = {
    category: ['Категория', [['', 'Все'], ['outerwear', 'Верхняя одежда'], ['knitwear', 'Трикотаж'], ['bottoms', 'Брюки и джинсы'], ['shoes', 'Обувь'], ['accessories', 'Аксессуары']]],
    size: ['Размер', [['', 'Все'], ['M', 'M'], ['L', 'L'], ['32', '32'], ['43', '43'], ['OS', 'Единый']]],
    condition: ['Состояние', [['', 'Все'], ['A', 'A'], ['B', 'B'], ['C', 'C']]],
    status: ['Наличие', [['', 'Все'], ['available', 'В наличии'], ['sold', 'Продано']]],
  };
  const sorts = [
    ['new', 'Сначала новые'],
    ['price-asc', 'Сначала дешёвые'],
    ['price-desc', 'Сначала дорогие'],
  ];
  let state = { ...defaults };
  let loadToken = 0;
  let searchTimer;

  function readQuery() {
    const query = new URLSearchParams(location.hash.split('?').slice(1).join('?'));
    state = { ...defaults, q: (query.get('q') || '').trim().slice(0, 80) };
    for (const [name, [, options]] of Object.entries(filtersByName)) {
      if (options.some(([value]) => value === query.get(name))) state[name] = query.get(name);
    }
    if (sorts.some(([value]) => value === query.get('sort'))) state.sort = query.get('sort');
  }

  function writeQuery() {
    const query = new URLSearchParams();
    for (const [name, value] of Object.entries(state)) {
      if (value !== defaults[name]) query.set(name, value);
    }
    history.replaceState(history.state, '', query.size ? `#/catalog?${query}` : '#/catalog');
  }

  function updateSearchState(filters) {
    writeQuery();
    const count = Object.keys(filtersByName).filter((name) => state[name]).length;
    const label = filters.querySelector('.filters__title');
    label.textContent = count ? `Фильтры (${count})` : 'Фильтры';
  }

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
    return sorts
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
          <p>Ойй... склад всё перерыл и ничиво не нашол &gt;~&lt; Попробуй поменять запрос или сбросить фильтры, ладненько?</p>
          <div class="empty-state__actions">
            <button class="btn btn--ghost" type="button" data-filters-reset>Сбросить фильтры</button>
          </div>
        </div>`
      : `<div class="catalog__grid">${cards}</div>`;

    return `<p class="catalog__count" id="catalog-count">Найдено: ${countText}</p>${body}`;
  }

  function loadingHtml() {
    const cards = Array.from({ length: 3 }, () => (
      `<div class="skeleton-card" aria-hidden="true">
        <div class="skeleton skeleton--media"></div>
        <div class="skeleton skeleton--line"></div>
        <div class="skeleton skeleton--title"></div>
      </div>`
    )).join('');
    return `<p class="catalog__count">Загрузка каталога...</p><div class="catalog__grid">${cards}</div>`;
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
          <p class="page-sub">Найдите вещь по названию или выберите категорию, размер и состояние.</p>
        </div>

        <div class="catalog__bar">
          <div class="catalog__search">
            <label class="field__label" for="catalog-search">Поиск по каталогу</label>
            <div class="search">
              ${u.icon('search')}
              <input class="input" id="catalog-search" type="search" placeholder="Название или описание" maxlength="80" value="${u.escapeHtml(state.q)}" autocomplete="off">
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
              ${Object.entries(filtersByName).map(([name, [title, options]]) => group(name, title, options)).join('')}
              <button class="btn btn--ghost btn--small filters__reset" type="button" data-filters-reset>Сбросить фильтры</button>
            </div>
          </aside>

          <div class="catalog__results"><p class="sr-only" id="catalog-status" role="status"></p><div id="catalog-results">${results}</div></div>
        </div>
      </div>
    </section>`;
  }

  async function load() {
    clearTimeout(searchTimer);
    const token = ++loadToken;
    const results = document.getElementById('catalog-results');
    if (!results) return;
    const status = document.getElementById('catalog-status');
    status.textContent = 'Загрузка каталога';
    results.setAttribute('aria-busy', 'true');
    const loadingTimer = setTimeout(() => {
      if (token === loadToken && results.isConnected) results.innerHTML = loadingHtml();
    }, 140);
    try {
      const data = await AT.api.getProducts({ ...state });
      if (token !== loadToken || !results.isConnected) return;
      AT.cache.products = {
        ...AT.cache.products,
        ...Object.fromEntries(data.items.map((product) => [product.id, product])),
      };
      results.innerHTML = resultsHtml(data);
      status.textContent = results.querySelector('#catalog-count').textContent;
    } catch (error) {
      if (token !== loadToken || !results.isConnected) return;
      status.textContent = '';
      results.innerHTML = errorHtml(error);
    } finally {
      clearTimeout(loadingTimer);
      if (token === loadToken) results.removeAttribute('aria-busy');
    }
  }

  function mount() {
    const search = document.getElementById('catalog-search');
    const sort = document.getElementById('catalog-sort');
    const filters = document.getElementById('catalog-filters');
    const results = document.getElementById('catalog-results');

    function resetFilters() {
      state = { ...defaults };
      search.value = state.q;
      sort.value = state.sort;
      filters.querySelectorAll('[data-filter]').forEach((input) => {
        input.checked = input.value === state[input.name];
      });
      updateSearchState(filters);
      search.focus();
      load();
    }

    updateSearchState(filters);
    search.addEventListener('input', () => {
      clearTimeout(searchTimer);
      ++loadToken;
      state.q = search.value.trim();
      writeQuery();
      searchTimer = setTimeout(() => {
        if (search.isConnected) load();
      }, 250);
    });

    sort.addEventListener('change', () => {
      state.sort = sort.value;
      writeQuery();
      load();
    });

    if (filters) {
      filters.addEventListener('change', (event) => {
        const input = event.target.closest('[data-filter]');
        if (!input) return;
        state[input.dataset.filter] = input.value;
        updateSearchState(filters);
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
          if (search?.isConnected) search.focus();
          return;
        }
        if (event.target.closest('[data-filters-reset]')) {
          resetFilters();
        }
      });
    }
  }

  return async function catalog() {
    clearTimeout(searchTimer);
    ++loadToken;
    readQuery();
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
