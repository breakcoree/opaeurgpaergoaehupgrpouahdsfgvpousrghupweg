AT.views.about = function about() {
  const u = AT.utils;
  const conditions = ['A', 'B', 'C'].map((code) => {
    const info = AT.views.conditionInfo(code);
    return `<div class="condition-row">
      <span class="condition-letter">${code}</span>
      <p><strong>${info.title}.</strong> ${info.text}.</p>
    </div>`;
  }).join('');

  return {
    title: 'О проекте: AvitoType',
    html: `<section class="page"><div class="wrap">
      <div class="page-head">
        <p class="kicker">Склад</p>
        <h1 class="page-title">О проекте</h1>
        <p class="page-sub">Магазин архивного стритвира. Каждая вещь в одном экземпляре.</p>
      </div>

      <div class="about-grid">
        <div class="prose">
          <h2>Что это за склад</h2>
          <p>В каталоге можно найти вещь по названию, размеру или состоянию. Корзина и история заказов доступны после входа в аккаунт.</p>
          <p>После оформления заказа вещь получает статус «Продано». Отмена возвращает её в каталог доступных товаров.</p>

          <h2>Как мы описываем вещи</h2>
          <p>В карточках указано состояние A, B или C. Замеры и дефекты в первом дропе оценены по фотографиям.</p>
          <p>Ремень на фото джинсов не входит в лот. В описании вещи это указано отдельно.</p>

          <h2>Доставка и оплата</h2>
          <p>При оформлении можно рассчитать стоимость получения. Курьер стоит 500 ₽ и бесплатен от 10 000 ₽. Пункт выдачи стоит 300 ₽, самовывоз бесплатен. Оплата и доставка на сайте недоступны.</p>

        </div>

        <aside>
          <div class="manifest">
            <div class="manifest__row"><span>Дроп</span><span>001 / 26SS</span></div>
            <div class="manifest__row"><span>Позиций</span><span>11</span></div>
            <div class="manifest__row"><span>Экземпляров</span><span>1 каждой</span></div>
          </div>

          <div class="rules__block">
            <h2 class="rules__title">Состояние</h2>
            ${conditions}
          </div>
        </aside>
      </div>
    </div></section>`,
  };
};

AT.views.contacts = function contacts() {
  return {
    title: 'Контакты: AvitoType',
    html: `<section class="page"><div class="wrap">
      <div class="page-head">
        <p class="kicker">Связь</p>
        <h1 class="page-title">Контакты</h1>
        <p class="page-sub">Оставьте сообщение о вещи или заказе.</p>
      </div>

      <div class="contacts-grid">
        <div class="contact-form">
          <form data-form="contacts" novalidate>
            <h2 class="form-section__title">Написать</h2>
            <div class="form-alert" role="alert" hidden></div>

            <div class="field" data-field="name">
              <label class="field__label" for="contact-name">Имя</label>
              <input class="input" id="contact-name" name="name" autocomplete="name" aria-describedby="contact-error-name">
              <span class="field__error" id="contact-error-name" data-error-for="name"></span>
            </div>

            <div class="field" data-field="email">
              <label class="field__label" for="contact-email">Email</label>
              <input class="input" id="contact-email" name="email" type="email" autocomplete="email" aria-describedby="contact-error-email">
              <span class="field__error" id="contact-error-email" data-error-for="email"></span>
            </div>

            <div class="field" data-field="text">
              <label class="field__label" for="contact-text">Сообщение</label>
              <textarea class="textarea" id="contact-text" name="text" maxlength="1000" aria-describedby="contact-error-text"></textarea>
              <span class="field__hint">От 10 до 1000 символов.</span>
              <span class="field__error" id="contact-error-text" data-error-for="text"></span>
            </div>

            <button class="btn btn--primary" type="submit">Отправить сообщение</button>
          </form>

          <div class="empty-state" id="contact-success" hidden>
            <h2 tabindex="-1">Сообщение сохранено</h2>
            <p>Ооо... сообщеньице долетееело ^_^ Теперь оно тут, всё харашо (ᵔᴥᵔ✿)</p>
            <div class="empty-state__actions">
              <button class="btn btn--ghost" type="button" data-action="contact-again">Написать ещё</button>
            </div>
          </div>
        </div>

        <aside class="contact-info">
          <h2>Обратная связь</h2>
          <p>мы возможна када нибудь тама с вами счетатамимся 0_o</p>
          <p>Сообщения сохраняются в приложении. Почтовые уведомления недоступны.</p>
        </aside>
      </div>
    </div></section>`,
  };
};

AT.views.seller = async function seller() {
  const u = AT.utils;
  const data = await AT.api.getProducts({});
  const options = data.items.map((product) => `<option value="${u.escapeHtml(product.id)}" data-price="${product.price}" data-title="${u.escapeHtml(product.title)}">${u.escapeHtml(product.title)} · ${u.formatPrice(product.price)}</option>`).join('');

  return {
    title: 'Для продавца: AvitoType',
    html: `<section class="page"><div class="wrap">
      <div class="page-head">
        <p class="kicker">Продавцу</p>
        <h1 class="page-title">Калькулятор выручки</h1>
        <p class="page-sub">Сколько вещей ушло со склада и на какую сумму. Считает в браузере, ничего не сохраняет.</p>
      </div>

      <div class="seller-grid">
        <form class="calc" data-form="seller" novalidate>
          <div class="form-alert" role="alert" hidden></div>

          <div class="field" data-field="productId">
            <label class="field__label" for="seller-product">Вещь</label>
            <select class="select" id="seller-product" name="productId" aria-describedby="seller-error-productId">${options}</select>
            <span class="field__error" id="seller-error-productId" data-error-for="productId"></span>
          </div>

          <div class="field" data-field="was">
            <label class="field__label" for="seller-was">Было на складе, шт.</label>
            <input class="input" id="seller-was" name="was" type="number" inputmode="numeric" min="0" step="1" value="10" aria-describedby="seller-error-was">
            <span class="field__error" id="seller-error-was" data-error-for="was"></span>
          </div>

          <div class="field" data-field="left">
            <label class="field__label" for="seller-left">Осталось, шт.</label>
            <input class="input" id="seller-left" name="left" type="number" inputmode="numeric" min="0" step="1" value="7" aria-describedby="seller-error-left">
            <span class="field__error" id="seller-error-left" data-error-for="left"></span>
          </div>

          <button class="btn btn--primary" type="submit">Посчитать</button>
        </form>

        <div class="calc-result" id="seller-result" aria-live="polite">
          <p class="note">Заполните поля и нажмите «Посчитать».</p>
        </div>
      </div>
    </div></section>`,
  };
};
