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
        <p class="page-sub">AvitoType: учебный магазин архивного стритвира. Одна вещь, один экземпляр, честное описание.</p>
      </div>

      <div class="about-grid">
        <div class="prose">
          <h2>Что это за склад</h2>
          <p>AvitoType начинался как учебная страница с тремя вещами. Сейчас это приложение с каталогом, избранным, корзиной и заказами. Товары и заказы хранятся в SQLite, а корзина и избранное в браузере.</p>
          <p>Формат простой: дроп из одиннадцати позиций, каждая вещь в одном экземпляре. После заказа вещь становится проданной, после отмены возвращается в наличие.</p>

          <h2>Как мы описываем вещи</h2>
          <p>Мы не обещаем «как новое». В карточке указаны состояние A, B или C, видимые дефекты и замеры. В демо-каталоге замеры и дефекты восстановлены по фотографиям: это ориентир, а не протокол примерки.</p>
          <p>Ремень на фото джинсов не входит в лот. В описании вещи это указано отдельно.</p>

          <h2>Доставка и оплата</h2>
          <p>Курьер 500 ₽, бесплатно от 10 000 ₽. Пункт выдачи 300 ₽. Самовывоз бесплатно, адрес склада подтверждаем в переписке. Оплата не подключена: заказ сохраняется в демо-базе.</p>

          <h2>Учебный проект</h2>
          <p>Фронтенд на HTML, CSS и JavaScript, сервер на Express, база SQLite, деплой через Docker. Проект учебный, поэтому не вводите настоящие персональные данные. Демо можно сбросить командой <code>npm run reset</code>.</p>
        </div>

        <aside>
          <div class="manifest">
            <div class="manifest__row"><span>Дроп</span><span>001 / 26SS</span></div>
            <div class="manifest__row"><span>Позиций</span><span>11</span></div>
            <div class="manifest__row"><span>Экземпляров</span><span>1 каждой</span></div>
            <div class="manifest__row"><span>Данные</span><span>Демо</span></div>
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
        <p class="page-sub">Вопрос по вещи или заказу? Напишите, сообщение сохранится в демо-базе.</p>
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
            <p>Оно лежит в демо-базе. Письма не уходят.</p>
            <div class="empty-state__actions">
              <button class="btn btn--ghost" type="button" data-action="contact-again">Написать ещё</button>
            </div>
          </div>
        </div>

        <aside class="contact-info">
          <h2>Демо-контакты</h2>
          <p class="contact-mail">hello@avitotype.example</p>
          <p>Это учебный адрес. Письма не отправляются, форма сохраняет сообщение в базе демо-проекта.</p>
          <p>Не вводите настоящие персональные данные.</p>
          <p>Ответ не гарантирован: это демо.</p>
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
