AT.views.checkout = function checkout() {
  const u = AT.utils;
  const items = AT.store.cart.items();
  const subtotal = AT.store.cart.subtotal();

  const unavailable = items.some((item) => item.status === 'sold');
  if (items.length === 0 || unavailable) {
    return {
      title: 'Оформление: AvitoType',
      html: `<section class="page"><div class="wrap">
        <div class="page-head"><p class="kicker">Заказ</p><h1 class="page-title">Оформление</h1></div>
        ${AT.views.emptyState({
          title: unavailable ? 'Часть вещей уже продана' : 'Корзина пуста',
          text: unavailable ? 'Уберите проданные вещи из корзины.' : 'Сначала добавьте вещь из каталога.',
          href: unavailable ? '#/cart' : '#/catalog',
          action: unavailable ? 'В корзину' : 'В каталог',
        })}
      </div></section>`,
    };
  }

  const deliveryPrice = (value) => {
    const cost = u.shippingFor(subtotal, value);
    return cost === 0 ? 'бесплатно' : u.formatPrice(cost);
  };

  const summaryItems = items.map((item) => `<div class="order-item">
    <span>${u.escapeHtml(item.title)} · ${u.escapeHtml(item.size)}</span>
    <span>${u.formatPrice(item.price)}</span>
  </div>`).join('');

  const courierShipping = u.shippingFor(subtotal, 'courier');
  const initialShipping = courierShipping === 0 ? 'бесплатно' : u.formatPrice(courierShipping);

  return {
    title: 'Оформление: AvitoType',
    html: `<section class="page">
      <div class="wrap">
        <div class="page-head">
          <p class="kicker">Заказ</p>
          <h1 class="page-title">Оформление</h1>
          <p class="page-sub">Укажите контакты и выберите способ получения для расчёта стоимости.</p>
        </div>

        <form class="checkout-form" data-form="checkout" novalidate>
          <div class="form-alert" id="checkout-alert" role="alert" hidden></div>

          <div class="checkout-layout">
            <div class="checkout-main">
              <div class="form-section">
                <h2 class="form-section__title">Контакты</h2>
                <div class="form-grid">
                  <div class="field" data-field="name">
                    <label class="field__label" for="checkout-name">Имя</label>
                    <input class="input" id="checkout-name" name="name" autocomplete="name" aria-describedby="error-name">
                    <span class="field__error" id="error-name" data-error-for="name"></span>
                  </div>
                  <div class="field" data-field="phone">
                    <label class="field__label" for="checkout-phone">Телефон</label>
                    <input class="input" id="checkout-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" aria-describedby="error-phone">
                    <span class="field__hint">Например, +7 900 000-00-00</span>
                    <span class="field__error" id="error-phone" data-error-for="phone"></span>
                  </div>
                  <div class="field field--wide" data-field="email">
                    <label class="field__label" for="checkout-email">Email</label>
                    <input class="input" id="checkout-email" name="email" type="email" autocomplete="email" aria-describedby="error-email">
                    <span class="field__error" id="error-email" data-error-for="email"></span>
                  </div>
                </div>
              </div>

              <div class="form-section">
                <h2 class="form-section__title">Доставка</h2>
                <div class="form-grid">
                  <div class="field field--wide" data-field="city">
                    <label class="field__label" for="checkout-city">Город</label>
                    <input class="input" id="checkout-city" name="city" autocomplete="address-level2" aria-describedby="error-city">
                    <span class="field__error" id="error-city" data-error-for="city"></span>
                  </div>

                  <div class="field field--wide" data-field="delivery">
                    <span class="field__label">Способ доставки</span>
                    <div class="delivery-options">
                      <label class="radio-block">
                        <input type="radio" name="delivery" value="courier" checked aria-describedby="error-delivery">
                        <span>
                          <span class="radio-block__title">Курьер</span>
                          <span class="radio-block__meta">От 10 000 ₽</span>
                        </span>
                        <span class="radio-block__price">${deliveryPrice('courier')}</span>
                      </label>
                      <label class="radio-block">
                        <input type="radio" name="delivery" value="pvz" aria-describedby="error-delivery">
                        <span>
                          <span class="radio-block__title">Пункт выдачи</span>
                          <span class="radio-block__meta">Адрес пункта укажите ниже</span>
                        </span>
                        <span class="radio-block__price">${deliveryPrice('pvz')}</span>
                      </label>
                      <label class="radio-block">
                        <input type="radio" name="delivery" value="pickup" aria-describedby="error-delivery">
                        <span>
                          <span class="radio-block__title">Самовывоз</span>
                          <span class="radio-block__meta">Адрес склада подтвердим в переписке</span>
                        </span>
                        <span class="radio-block__price">${deliveryPrice('pickup')}</span>
                      </label>
                    </div>
                    <span class="field__error" id="error-delivery" data-error-for="delivery"></span>
                  </div>

                  <div class="field field--wide" id="address-field" data-field="address">
                    <label class="field__label" for="checkout-address">Адрес</label>
                    <input class="input" id="checkout-address" name="address" autocomplete="street-address" aria-describedby="error-address">
                    <span class="field__hint">Улица, дом, квартира или адрес пункта выдачи.</span>
                    <span class="field__error" id="error-address" data-error-for="address"></span>
                  </div>
                </div>
              </div>

              <div class="form-section">
                <h2 class="form-section__title">Комментарий и подтверждение</h2>
                <div class="field" data-field="comment">
                  <label class="field__label" for="checkout-comment">Комментарий</label>
                  <textarea class="textarea" id="checkout-comment" name="comment" maxlength="500" aria-describedby="error-comment"></textarea>
                  <span class="field__hint">До 500 символов.</span>
                  <span class="field__error" id="error-comment" data-error-for="comment"></span>
                </div>

                <div class="field" data-field="agreement">
                  <label class="checkbox">
                    <input type="checkbox" name="agreement" id="checkout-agreement" aria-describedby="error-agreement">
                    <span>Подтверждаю данные заказа.</span>
                  </label>
                  <span class="field__error" id="error-agreement" data-error-for="agreement"></span>
                </div>
              </div>
            </div>

            <aside class="checkout-summary" aria-label="Итог заказа">
              <div class="form-section__title">Итог</div>
              ${summaryItems}
              <div class="summary-row"><span>Товары</span><span>${u.formatPrice(subtotal)}</span></div>
              <div class="summary-row"><span>Доставка</span><span data-checkout-shipping>${initialShipping}</span></div>
              <div class="checkout-summary__total"><span>Итого</span><span data-checkout-total>${u.formatPrice(subtotal + courierShipping)}</span></div>
              <button class="btn btn--primary" type="submit" data-submit>Подтвердить заказ</button>
              <p class="summary-note">Заказ появится в личном кабинете. Оплата и доставка недоступны.</p>
            </aside>
          </div>
        </form>
      </div>
    </section>`,
    mount() {
      const form = document.querySelector('[data-form="checkout"]');
      if (!form) return;

      const update = () => {
        const delivery = form.elements.delivery.value;
        const addressField = document.getElementById('address-field');
        const address = form.elements.address;
        if (delivery === 'pickup') {
          if (addressField) addressField.hidden = true;
          address.required = false;
          address.value = '';
        } else {
          if (addressField) addressField.hidden = false;
          address.required = true;
        }

        const shipping = u.shippingFor(subtotal, delivery);
        const shippingEl = document.querySelector('[data-checkout-shipping]');
        const totalEl = document.querySelector('[data-checkout-total]');
        if (shippingEl) {
          shippingEl.textContent = shipping === 0 ? 'бесплатно' : u.formatPrice(shipping);
        }
        if (totalEl) {
          totalEl.textContent = u.formatPrice(subtotal + shipping);
        }
      };

      form.querySelectorAll('input[name="delivery"]').forEach((input) => {
        input.addEventListener('change', update);
      });
      update();
    },
  };
};
