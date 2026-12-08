const { resetDemoData } = require('./seed');

function mapProduct(row) {
  return {
    id: row.id,
    code: row.code,
    title: row.title,
    category: row.category,
    size: row.size,
    condition: row.condition,
    price: row.price,
    status: row.status,
    drop: row.drop_name,
    description: row.description,
    defects: JSON.parse(row.defects),
    measurements: JSON.parse(row.measurements),
    image: row.image,
    alt: row.alt,
  };
}

function createRepo(db) {
  return {
    listProducts(filters) {
      const where = [];
      const params = [];

      if (filters.q) {
        where.push('search_text LIKE ?');
        params.push(`%${filters.q.toLocaleLowerCase('ru')}%`);
      }
      if (filters.category) {
        where.push('category = ?');
        params.push(filters.category);
      }
      if (filters.size) {
        where.push('size = ?');
        params.push(filters.size);
      }
      if (filters.condition) {
        where.push('condition = ?');
        params.push(filters.condition);
      }
      if (filters.status) {
        where.push('status = ?');
        params.push(filters.status);
      }

      const whereSql = where.length > 0 ? ` WHERE ${where.join(' AND ')}` : '';
      const orderSql = {
        new: ' ORDER BY sort_order ASC',
        'price-asc': ' ORDER BY price ASC, sort_order ASC',
        'price-desc': ' ORDER BY price DESC, sort_order ASC',
      }[filters.sort];

      const total = db
        .prepare(`SELECT COUNT(*) AS n FROM products${whereSql}`)
        .get(...params).n;
      const rows = db
        .prepare(`SELECT * FROM products${whereSql}${orderSql}`)
        .all(...params);

      return { items: rows.map(mapProduct), total };
    },

    getProduct(id) {
      const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
      return row ? mapProduct(row) : null;
    },

    resetDemoData() {
      resetDemoData(db);
    },

    health() {
      return db.prepare('SELECT 1 AS ok').get().ok === 1;
    },
  };
}

module.exports = { createRepo, mapProduct };
