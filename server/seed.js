const PRODUCTS = [
  {
    id: 'at-001',
    code: 'AT-001',
    title: 'Дафлкот на меху',
    category: 'outerwear',
    size: 'M',
    condition: 'B',
    price: 7000,
    status: 'available',
    drop_name: 'Дроп 001 / 26SS',
    description:
      'Тёплый дафлкот с меховой отделкой капюшона. Застёжки-палочки, два кармана. Носился аккуратно, мех без проплешин.',
    defects: ['потёртости на манжетах', 'лёгкий залом на левом рукаве'],
    measurements: [
      { label: 'Грудь', value: '58 см' },
      { label: 'Длина', value: '70 см' },
      { label: 'Рукав', value: '62 см' },
      { label: 'Плечи', value: '48 см' },
    ],
    image: '/assets/img/jacket.jpg',
    alt: 'Бежевый дафлкот с меховой отделкой капюшона на серой плитке',
    sort_order: 1,
  },
  {
    id: 'at-002',
    code: 'AT-002',
    title: 'Ботинки на молнии',
    category: 'shoes',
    size: '43',
    condition: 'B',
    price: 5000,
    status: 'available',
    drop_name: 'Дроп 001 / 26SS',
    description:
      'Кожаные ботинки на молнии, утеплённые. Молнии рабочие, подошва без трещин. Носились один сезон.',
    defects: ['потёртости на подошве', 'заметная носка'],
    measurements: [
      { label: 'Стелька', value: '28 см' },
      { label: 'Высота голенища', value: '24 см' },
      { label: 'Каблук', value: '3 см' },
    ],
    image: '/assets/img/boots.jpg',
    alt: 'Чёрные кожаные ботинки на молнии на светлом полу',
    sort_order: 2,
  },
  {
    id: 'at-003',
    code: 'AT-003',
    title: 'Джинсы bootcut',
    category: 'bottoms',
    size: '32',
    condition: 'C',
    price: 3000,
    status: 'sold',
    drop_name: 'Дроп 001 / 26SS',
    description:
      'Тёмно-коричневые джинсы с расклешённым низом. Ремень на фото не продаётся, в лот входят только джинсы.',
    defects: ['потёртости на коленях', 'катышки по внутреннему шву'],
    measurements: [
      { label: 'Пояс', value: '82 см' },
      { label: 'Длина по внутреннему шву', value: '78 см' },
      { label: 'Длина по внешнему шву', value: '108 см' },
      { label: 'Ширина низа', value: '24 см' },
    ],
    image: '/assets/img/jeans.jpg',
    alt: 'Тёмно-коричневые джинсы bootcut с ремнём на каменном полу',
    sort_order: 3,
  },
];

function insertProducts(db) {
  const insert = db.prepare(`
    INSERT INTO products (
      id, code, title, category, size, condition, price, status, drop_name,
      description, defects, measurements, search_text, image, alt, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const p of PRODUCTS) {
    insert.run(
      p.id,
      p.code,
      p.title,
      p.category,
      p.size,
      p.condition,
      p.price,
      p.status,
      p.drop_name,
      p.description,
      JSON.stringify(p.defects),
      JSON.stringify(p.measurements),
      `${p.title} ${p.description}`.toLocaleLowerCase('ru'),
      p.image,
      p.alt,
      p.sort_order,
    );
  }
}

function seedProducts(db) {
  const row = db.prepare('SELECT COUNT(*) AS n FROM products').get();
  if (row.n > 0) return;

  db.exec('BEGIN');
  try {
    insertProducts(db);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function resetDemoData(db) {
  db.exec('BEGIN');
  try {
    db.exec('DELETE FROM order_items');
    db.exec('DELETE FROM orders');
    db.exec('DELETE FROM messages');
    db.exec('DELETE FROM products');
    db.exec("DELETE FROM sqlite_sequence WHERE name IN ('orders', 'order_items', 'messages')");
    insertProducts(db);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

module.exports = { PRODUCTS, seedProducts, resetDemoData };
