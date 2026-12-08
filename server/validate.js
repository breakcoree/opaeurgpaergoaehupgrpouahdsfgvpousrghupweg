const { ApiError } = require('./errors');

const CATEGORIES = ['outerwear', 'knitwear', 'bottoms', 'shoes', 'accessories'];
const CONDITIONS = ['A', 'B', 'C'];
const STATUSES = ['available', 'sold'];
const SORTS = ['new', 'price-asc', 'price-desc'];
const DELIVERIES = ['courier', 'pvz', 'pickup'];

function fail(fields) {
  throw new ApiError(400, 'VALIDATION_ERROR', 'Проверьте поля', fields);
}

function asString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function validateProductQuery(query = {}) {
  const fields = {};
  const q = asString(query.q);
  const category = asString(query.category);
  const size = asString(query.size);
  const condition = asString(query.condition);
  const status = asString(query.status);
  const sort = asString(query.sort);

  if (q.length > 80) fields.q = 'Поисковый запрос слишком длинный';
  if (size.length > 10) fields.size = 'Слишком длинный размер';
  if (category && !CATEGORIES.includes(category)) fields.category = 'Неизвестная категория';
  if (condition && !CONDITIONS.includes(condition)) fields.condition = 'Неизвестное состояние';
  if (status && !STATUSES.includes(status)) fields.status = 'Неизвестный статус';
  if (sort && !SORTS.includes(sort)) fields.sort = 'Неизвестная сортировка';

  if (Object.keys(fields).length > 0) fail(fields);

  return {
    q,
    category,
    size,
    condition,
    status,
    sort: sort || 'new',
  };
}

function normalizePhone(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    return null;
  }
  if (digits.length === 11 && (digits.startsWith('7') || digits.startsWith('8'))) {
    return `+7${digits.slice(1)}`;
  }
  if (digits.length === 10) {
    return `+7${digits}`;
  }
  return `+${digits}`;
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

function validateOrder(body = {}) {
  const fields = {};
  const rawItems = Array.isArray(body.items) ? body.items : [];
  const ids = [];

  for (const item of rawItems) {
    const id = asString(item && item.productId);
    if (!id) {
      fields.items = 'Укажите вещи из каталога';
      break;
    }
    if (!ids.includes(id)) ids.push(id);
  }

  if (rawItems.length === 0) fields.items = 'Корзина пуста';
  if (ids.length > 10) fields.items = 'В одном заказе не больше 10 вещей';
  if (!fields.items && rawItems.length !== ids.length) {
    fields.items = 'Вещи не должны повторяться';
  }

  const customer = body.customer && typeof body.customer === 'object' ? body.customer : {};
  const name = asString(customer.name);
  const phone = normalizePhone(customer.phone);
  const email = asString(customer.email).toLowerCase();
  const city = asString(customer.city);
  const delivery = asString(body.delivery);
  const address = delivery === 'pickup' ? '' : asString(customer.address);
  const comment = asString(customer.comment);

  if (name.length < 2 || name.length > 60) fields.name = 'Имя от 2 до 60 символов';
  if (!phone) fields.phone = 'Телефон в формате +7 900 000-00-00';
  if (!isEmail(email)) fields.email = 'Некорректный email';
  if (city.length < 2 || city.length > 60) fields.city = 'Город от 2 до 60 символов';
  if (!DELIVERIES.includes(delivery)) fields.delivery = 'Выберите способ доставки';
  if (delivery !== 'pickup' && (address.length < 5 || address.length > 160)) {
    fields.address = 'Адрес от 5 до 160 символов';
  }
  if (comment.length > 500) fields.comment = 'Комментарий до 500 символов';

  if (Object.keys(fields).length > 0) fail(fields);

  return {
    items: ids.map((productId) => ({ productId })),
    customer: { name, phone, email, city, address, comment },
    delivery,
  };
}

function validateMessage(body = {}) {
  const fields = {};
  const name = asString(body.name);
  const email = asString(body.email).toLowerCase();
  const text = asString(body.text);

  if (name.length < 2 || name.length > 60) fields.name = 'Имя от 2 до 60 символов';
  if (!isEmail(email)) fields.email = 'Некорректный email';
  if (text.length < 10 || text.length > 1000) fields.text = 'Сообщение от 10 до 1000 символов';

  if (Object.keys(fields).length > 0) fail(fields);

  return { name, email, text };
}

module.exports = {
  validateProductQuery,
  validateOrder,
  validateMessage,
  normalizePhone,
  isEmail,
};
