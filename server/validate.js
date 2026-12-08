const { ApiError } = require('./errors');

const CATEGORIES = ['outerwear', 'shoes', 'bottoms'];
const CONDITIONS = ['A', 'B', 'C'];
const STATUSES = ['available', 'sold'];
const SORTS = ['new', 'price-asc', 'price-desc'];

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

module.exports = { validateProductQuery };
