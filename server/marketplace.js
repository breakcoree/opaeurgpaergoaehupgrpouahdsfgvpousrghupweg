const { randomUUID } = require('node:crypto');
const { ApiError } = require('./errors');
const { mapProduct } = require('./repo');
const { validateProductQuery } = require('./validate');

const IMAGE_PREFIX = '/api/product-images/';
const PLACEHOLDER = '/assets/img/placeholder.svg';
const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

function listingFields(body, previousDescription = '') {
  const { category, condition, size } = validateProductQuery(body);
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const value = body.description === undefined ? previousDescription : body.description;
  const description = typeof value === 'string' ? value.trim() : '';
  const price = body.price;
  if (!category || !condition || !size || title.length < 2 || title.length > 80 ||
      description.length < 2 || description.length > 1000 ||
      !Number.isInteger(price) || price < 1 || price > 10000000) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Проверьте название, категорию, размер, состояние, цену и описание');
  }
  return { title, description, category, size, condition, price };
}

function readDefects(value) {
  if (value === undefined) return null;
  if (!Array.isArray(value) || value.length > 20 ||
      value.some((line) => typeof line !== 'string' || line.trim().length > 160)) {
    throw new ApiError(400, 'INVALID_DEFECTS', 'Укажите до 20 дефектов, каждый до 160 символов');
  }
  return JSON.stringify(value.map((line) => line.trim()).filter(Boolean));
}

function readPhoto(value) {
  if (value === undefined) return null;
  const match = typeof value === 'string'
    && /^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) throw new ApiError(400, 'INVALID_PHOTO', 'Загрузите фото в формате JPEG, PNG или WebP');
  const bytes = Buffer.from(match[1], 'base64');
  if (bytes.length > MAX_PHOTO_BYTES) {
    throw new ApiError(413, 'PHOTO_TOO_LARGE', 'Фото должно быть до 3 МБ');
  }
  let mime;
  if (bytes.length > 10 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
      && bytes.at(-2) === 255 && bytes.at(-1) === 217) mime = 'image/jpeg';
  if (bytes.length >= 33 && bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
      && bytes.toString('ascii', 12, 16) === 'IHDR') mime = 'image/png';
  if (bytes.length >= 16 && bytes.toString('ascii', 0, 4) === 'RIFF'
      && bytes.toString('ascii', 8, 12) === 'WEBP') mime = 'image/webp';
  if (!mime || !value.startsWith('data:' + mime + ';')) {
    throw new ApiError(400, 'INVALID_PHOTO', 'Содержимое фото не соответствует его формату');
  }
  return { bytes, mime };
}

function createMarketplace(db) {
  const findProduct = db.prepare('SELECT * FROM catalog_products WHERE id = ?');
  function cart(userId) {
    return db.prepare(
      'SELECT p.* FROM cart_items c JOIN catalog_products p ON p.id = c.product_id WHERE c.user_id = ? ORDER BY c.rowid',
    ).all(userId).map((row) => ({ ...mapProduct(row), productId: row.id }));
  }

  return {
    cart,
    addToCart(userId, productId) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const row = db.prepare('SELECT status FROM catalog_products WHERE id = ?').get(productId);
        if (!row) throw new ApiError(404, 'NOT_FOUND', 'Вещь не найдена');
        if (row.status !== 'available') throw new ApiError(409, 'PRODUCT_SOLD', 'Вещь уже продана');
        const count = db.prepare('SELECT COUNT(*) AS n FROM cart_items WHERE user_id = ?').get(userId).n;
        const exists = db.prepare('SELECT 1 FROM cart_items WHERE user_id = ? AND product_id = ?')
          .get(userId, productId);
        if (!exists && count >= 10) {
          throw new ApiError(409, 'CART_FULL', 'В корзине уже 10 вещей');
        }
        db.prepare('INSERT OR IGNORE INTO cart_items (user_id, product_id) VALUES (?, ?)')
          .run(userId, productId);
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
      return cart(userId);
    },

    removeFromCart(userId, productId) {
      db.prepare('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?').run(userId, productId);
      return cart(userId);
    },

    saveListing(body = {}, existingId) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const current = existingId && findProduct.get(existingId);
        if (existingId && !current) throw new ApiError(404, 'NOT_FOUND', 'Объявление не найдено');
        const fields = listingFields(body, current?.description);
        const photo = readPhoto(body.photo);
        const defects = readDefects(body.defects);
        const id = current?.id ?? randomUUID();
        const code = current?.code ?? ('AT-' + id.toUpperCase());
        const search = [fields.title, fields.description, code].join(' ').toLocaleLowerCase('ru');
        const photoId = photo ? randomUUID() : null;
        const image = photoId ? IMAGE_PREFIX + photoId : current?.image ?? PLACEHOLDER;
        const alt = photoId || image === PLACEHOLDER || image.startsWith(IMAGE_PREFIX)
          ? fields.title : current.alt;
        if (current) {
          db.prepare(
            'UPDATE products SET title = ?, category = ?, size = ?, condition = ?, price = ?, description = ?, defects = COALESCE(?, defects), search_text = ?, image = ?, alt = ? WHERE id = ?',
          ).run(fields.title, fields.category, fields.size, fields.condition, fields.price,
            fields.description, defects, search, image, alt, id);
        } else {
          db.prepare(
            "INSERT INTO products (id, code, title, category, size, condition, price, drop_name, description, defects, measurements, search_text, image, alt, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, 'Объявления', ?, ?, '[]', ?, ?, ?, (SELECT COALESCE(MIN(sort_order), 0) - 1 FROM products))",
          ).run(id, code, fields.title, fields.category, fields.size, fields.condition, fields.price,
            fields.description, defects ?? '[]', search, image, alt);
        }
        if (photo) {
          db.prepare('INSERT INTO product_images (id, product_id, mime_type, content) VALUES (?, ?, ?, ?)')
            .run(photoId, id, photo.mime, photo.bytes);
          db.prepare(
            'DELETE FROM product_images WHERE product_id = ? AND id <> ? AND NOT EXISTS (SELECT 1 FROM order_items WHERE image = ? || product_images.id)',
          ).run(id, photoId, IMAGE_PREFIX);
        }
        const saved = mapProduct(findProduct.get(id));
        db.exec('COMMIT');
        return saved;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },

    removeListing(productId) {
      db.exec('BEGIN IMMEDIATE');
      try {
        if (!db.prepare('SELECT id FROM products WHERE id = ?').get(productId)) {
          throw new ApiError(404, 'NOT_FOUND', 'Объявление не найдено');
        }
        db.prepare('INSERT OR IGNORE INTO removed_products (product_id) VALUES (?)').run(productId);
        db.prepare('DELETE FROM cart_items WHERE product_id = ?').run(productId);
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },

    getImage(id) {
      return db.prepare('SELECT mime_type, content FROM product_images WHERE id = ?').get(id);
    },

    sellerDashboard() {
      const products = db.prepare(
        'SELECT * FROM catalog_products ORDER BY sort_order',
      ).all().map(mapProduct);
      const sales = db.prepare(
        'SELECT o.number, o.created_at AS createdAt, o.status, i.title, i.price FROM order_items i JOIN orders o ON o.id = i.order_id ORDER BY o.id DESC, i.id',
      ).all();
      return { products, sales };
    },

    adminDashboard() {
      const users = db.prepare('SELECT id, email, role FROM users ORDER BY email').all();
      const orders = db.prepare(
        'SELECT o.id, o.number, o.status, o.created_at AS createdAt, o.total, u.id AS userId, u.email FROM orders o LEFT JOIN users u ON u.id = o.client_id ORDER BY o.created_at DESC, o.id DESC',
      ).all();
      return { users, orders };
    },
  };
}

module.exports = { createMarketplace };
