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
  {
    id: 'at-004',
    code: 'AT-004',
    title: 'Бомбер зимний Acne Studios с шерстью',
    category: 'outerwear',
    size: 'M',
    condition: 'A',
    price: 18000,
    status: 'available',
    drop_name: 'Дроп 001 / 26SS',
    description:
      'Чёрный зимний бомбер с шерстяной подкладкой капюшона. Новый, с биркой. Молния, два кармана и карман на рукаве.',
    defects: [],
    measurements: [
      { label: 'Грудь', value: '60 см' },
      { label: 'Длина', value: '64 см' },
      { label: 'Рукав', value: '64 см' },
    ],
    image: '/assets/img/bomber-acne.jpg',
    alt: 'Чёрный бомбер с шерстяной подкладкой капюшона и биркой Acne Studios',
    sort_order: 4,
  },
  {
    id: 'at-005',
    code: 'AT-005',
    title: 'Джинсы bootcut No Faith Studios деним type',
    category: 'bottoms',
    size: '32',
    condition: 'A',
    price: 6500,
    status: 'available',
    drop_name: 'Дроп 001 / 26SS',
    description:
      'Чёрные широкие джинсы с кнопочной ширинкой. Плотный деним, расклешённый низ, посажены низко.',
    defects: [],
    measurements: [
      { label: 'Пояс', value: '82 см' },
      { label: 'Длина по внутреннему шву', value: '80 см' },
      { label: 'Длина по внешнему шву', value: '110 см' },
      { label: 'Ширина низа', value: '26 см' },
    ],
    image: '/assets/img/jeans-nf.jpg',
    alt: 'Чёрные широкие джинсы с кнопочной ширинкой на сером фоне',
    sort_order: 5,
  },
  {
    id: 'at-006',
    code: 'AT-006',
    title: 'Свитер Enfants Riches Déprimés 27FW archive',
    category: 'knitwear',
    size: 'M',
    condition: 'B',
    price: 9000,
    status: 'available',
    drop_name: 'Дроп 001 / 26SS',
    description:
      'Свитер крупной вязки с цветными полосами и V-образным вырезом. Архив 27FW, вязка плотная.',
    defects: ['лёгкие катышки на рукавах'],
    measurements: [
      { label: 'Грудь', value: '56 см' },
      { label: 'Длина', value: '66 см' },
      { label: 'Рукав', value: '60 см' },
    ],
    image: '/assets/img/sweater-erd.jpg',
    alt: 'Серый свитер крупной вязки с цветными полосами и V-вырезом',
    sort_order: 6,
  },
  {
    id: 'at-007',
    code: 'AT-007',
    title: 'Лонгслив No Faith Studios button knit',
    category: 'knitwear',
    size: 'M',
    condition: 'A',
    price: 4000,
    status: 'available',
    drop_name: 'Дроп 001 / 26SS',
    description:
      'Лонгслив с кнопочной планкой, плотный трикотаж. В лот входит светлый вариант, чёрный показан для сравнения.',
    defects: [],
    measurements: [
      { label: 'Грудь', value: '54 см' },
      { label: 'Длина', value: '70 см' },
      { label: 'Рукав', value: '64 см' },
    ],
    image: '/assets/img/longsleeve-nf.jpg',
    alt: 'Светлый и чёрный лонгсливы с кнопочной планкой на деревянном полу',
    sort_order: 7,
  },
  {
    id: 'at-008',
    code: 'AT-008',
    title: 'Свитшот полузамок Jaded London type',
    category: 'knitwear',
    size: 'L',
    condition: 'B',
    price: 7000,
    status: 'available',
    drop_name: 'Дроп 001 / 26SS',
    description:
      'Чёрный свитшот на полумолнии с клетчатым воротником и манжетами. Свободная посадка.',
    defects: ['лёгкие потёртости на манжетах'],
    measurements: [
      { label: 'Грудь', value: '60 см' },
      { label: 'Длина', value: '66 см' },
      { label: 'Рукав', value: '62 см' },
    ],
    image: '/assets/img/sweatshirt-jaded.jpg',
    alt: 'Чёрный свитшот на полумолнии с клетчатым воротником и манжетами',
    sort_order: 8,
  },
  {
    id: 'at-009',
    code: 'AT-009',
    title: 'Шапка indie sleaze archive Erd type',
    category: 'accessories',
    size: 'OS',
    condition: 'B',
    price: 3500,
    status: 'available',
    drop_name: 'Дроп 001 / 26SS',
    description:
      'Чёрная вязаная шапка с жаккардовыми черепами на отвороте. Архив indie sleaze.',
    defects: ['затяжки на полотне'],
    measurements: [{ label: 'Обхват', value: '54-58 см' }],
    image: '/assets/img/beanie-erd.jpg',
    alt: 'Чёрная вязаная шапка с черепами на отвороте',
    sort_order: 9,
  },
  {
    id: 'at-010',
    code: 'AT-010',
    title: 'Шарф Saint Laurent Hedi Slimane type',
    category: 'accessories',
    size: 'OS',
    condition: 'B',
    price: 15000,
    status: 'available',
    drop_name: 'Дроп 001 / 26SS',
    description:
      'Шерстяной шарф в клетку с бахромой. Saint Laurent, период Hedi Slimane.',
    defects: ['лёгкие зацепки'],
    measurements: [{ label: 'Размер', value: '180×30 см' }],
    image: '/assets/img/scarf-sl.jpg',
    alt: 'Серо-бежевый шерстяной шарф в клетку с бахромой на деревянном полу',
    sort_order: 10,
  },
  {
    id: 'at-011',
    code: 'AT-011',
    title: 'Cinzia Araia double-zip black leather/white nylon',
    category: 'shoes',
    size: '43',
    condition: 'B',
    price: 16000,
    status: 'available',
    drop_name: 'Дроп 001 / 26SS',
    description:
      'Белые кожаные высокие кеды с двойной молнией и чёрными вставками. Cinzia Araia, плотная подошва.',
    defects: ['потёртости на подошве', 'заметная носка'],
    measurements: [
      { label: 'Стелька', value: '28 см' },
      { label: 'Высота', value: '18 см' },
    ],
    image: '/assets/img/sneakers-cinzia.jpg',
    alt: 'Белые высокие кеды с двойной молнией и чёрными вставками на коробке',
    sort_order: 11,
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
