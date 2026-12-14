const { resetDemoData } = require('./seed');
const { ApiError } = require('./errors');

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

function shippingFor(subtotal, delivery) {
  if (delivery === 'pickup') return 0;
  if (delivery === 'pvz') return 300;
  return subtotal >= 10000 ? 0 : 500;
}

function createRepo(db) {
  function mapOrder(row) {
    const items = db
      .prepare(
        `SELECT product_id, title, code, price, size, image, alt
         FROM order_items WHERE order_id = ? ORDER BY id ASC`,
      )
      .all(row.id)
      .map((item) => ({
        productId: item.product_id,
        title: item.title,
        code: item.code,
        price: item.price,
        size: item.size,
        image: item.image,
        alt: item.alt,
      }));

    return {
      id: row.id,
      number: row.number,
      createdAt: row.created_at,
      status: row.status,
      items,
      customer: {
        name: row.customer_name,
        phone: row.customer_phone,
        email: row.customer_email,
        city: row.city,
        address: row.address ?? '',
        comment: row.comment ?? '',
      },
      delivery: row.delivery,
      subtotal: row.subtotal,
      shipping: row.shipping,
      total: row.total,
    };
  }

  function getOrderById(id) {
    const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    return row ? mapOrder(row) : null;
  }

  return {
    getOrderById,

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
        .prepare(`SELECT COUNT(*) AS n FROM catalog_products${whereSql}`)
        .get(...params).n;
      const rows = db
        .prepare(`SELECT * FROM catalog_products${whereSql}${orderSql}`)
        .all(...params);

      return { items: rows.map(mapProduct), total };
    },

    getProduct(id) {
      const row = db.prepare('SELECT * FROM catalog_products WHERE id = ?').get(id);
      return row ? mapProduct(row) : null;
    },

    createOrder({ clientId, items, customer, delivery }) {
      const getProductRow = db.prepare('SELECT * FROM catalog_products WHERE id = ?');
      const sell = db.prepare(
        "UPDATE products SET status = 'sold' WHERE id = ? AND status = 'available'",
      );
      const insertOrder = db.prepare(`
        INSERT INTO orders (
          number, client_id, created_at, status, customer_name, customer_phone,
          customer_email, city, address, comment, delivery, subtotal, shipping, total
        ) VALUES (NULL, ?, ?, 'new', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const setNumber = db.prepare('UPDATE orders SET number = ? WHERE id = ?');
      const insertItem = db.prepare(`
        INSERT INTO order_items (order_id, product_id, title, code, price, size, image, alt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);

      db.exec('BEGIN IMMEDIATE');
      try {
        let subtotal = 0;
        const rows = [];

        for (const item of items) {
          const row = getProductRow.get(item.productId);
          if (!row) {
            throw new ApiError(404, 'NOT_FOUND', `Вещь ${item.productId} не найдена`);
          }
          if (row.status !== 'available') {
            throw new ApiError(
              409,
              'PRODUCT_SOLD',
              `Вещь ${row.code} уже продана`,
              { items: 'Уберите проданную вещь из корзины' },
            );
          }
          rows.push(row);
          subtotal += row.price;
        }

        const shipping = shippingFor(subtotal, delivery);
        const total = subtotal + shipping;
        const now = new Date();
        const createdAt = now.toISOString();
        const localDate = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;

        for (const row of rows) {
          const result = sell.run(row.id);
          if (result.changes !== 1) {
            throw new ApiError(
              409,
              'PRODUCT_SOLD',
              `Вещь ${row.code} уже продана`,
              { items: 'Уберите проданную вещь из корзины' },
            );
          }
        }

        const inserted = insertOrder.run(
          clientId,
          createdAt,
          customer.name,
          customer.phone,
          customer.email,
          customer.city,
          customer.address,
          customer.comment,
          delivery,
          subtotal,
          shipping,
          total,
        );
        const orderId = Number(inserted.lastInsertRowid);
        const number = `AT-${localDate}-${String(orderId).padStart(4, '0')}`;
        setNumber.run(number, orderId);

        const removeCartItem = db.prepare('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?');
        for (const row of rows) {
          removeCartItem.run(clientId, row.id);
          insertItem.run(
            orderId,
            row.id,
            row.title,
            row.code,
            row.price,
            row.size,
            row.image,
            row.alt,
          );
        }

        db.exec('COMMIT');
        return getOrderById(orderId);
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },

    getOrder(clientId, id) {
      const row = db
        .prepare('SELECT * FROM orders WHERE id = ? AND client_id = ?')
        .get(Number(id), clientId);
      return row ? mapOrder(row) : null;
    },

    listOrders(clientId) {
      const rows = db
        .prepare(
          'SELECT * FROM orders WHERE client_id = ? ORDER BY created_at DESC, id DESC',
        )
        .all(clientId);
      return rows.map(mapOrder);
    },

    cancelOrder(clientId, id, { admin = false } = {}) {
      const orderId = Number(id);
      db.exec('BEGIN IMMEDIATE');
      try {
        const row = admin
          ? db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId)
          : db.prepare('SELECT * FROM orders WHERE id = ? AND client_id = ?').get(orderId, clientId);
        if (!row) {
          throw new ApiError(404, 'NOT_FOUND', 'Заказ не найден');
        }
        if (row.status !== 'new') {
          throw new ApiError(409, 'ORDER_NOT_CANCELLABLE', 'Заказ уже нельзя отменить');
        }

        db.prepare("UPDATE orders SET status = 'cancelled' WHERE id = ?").run(orderId);
        const items = db
          .prepare('SELECT product_id FROM order_items WHERE order_id = ?')
          .all(orderId);
        const restore = db.prepare(
          "UPDATE products SET status = 'available' WHERE id = ? AND status = 'sold'",
        );
        for (const item of items) {
          restore.run(item.product_id);
        }

        db.exec('COMMIT');
        return getOrderById(orderId);
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },

    createMessage({ clientId, name, email, text }) {
      const createdAt = new Date().toISOString();
      const result = db
        .prepare(
          'INSERT INTO messages (client_id, created_at, name, email, text) VALUES (?, ?, ?, ?, ?)',
        )
        .run(clientId, createdAt, name, email, text);
      return {
        id: Number(result.lastInsertRowid),
        createdAt,
        name,
        email,
        text,
      };
    },

    resetDemoData() {
      resetDemoData(db);
    },

    health() {
      return db.prepare('SELECT 1 AS ok').get().ok === 1;
    },
  };
}

module.exports = { createRepo, mapProduct, shippingFor };
