const express = require('express');
const db = require('../database/db');

const router = express.Router();

router.get('/', (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
  const offset = Math.max(Number(req.query.offset) || 0, 0);

  let queryCount = 0;
  const startedAt = process.hrtime.bigint();

  // Initial query: fetch the products.
  const products = db.prepare(`
    SELECT id, name, description, price, stock, category_id
    FROM products
    ORDER BY id
    LIMIT ? OFFSET ?
  `).all(limit, offset);

  queryCount++;

  // Intentionally inefficient: two additional queries per product.
  const enrichedProducts = products.map(product => {
    const category = db.prepare(
      'SELECT id, name FROM categories WHERE id = ?'
    ).get(product.category_id);

    queryCount++;

    const reviews = db.prepare(
      'SELECT rating FROM reviews WHERE product_id = ?'
    ).all(product.id);

    queryCount++;

    const averageRating = reviews.length
      ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
      : 0;

    return {
      ...product,
      category,
      averageRating: Number(averageRating.toFixed(2)),
      reviewCount: reviews.length
    };
  });

  const durationMs = Number(
    process.hrtime.bigint() - startedAt
  ) / 1e6;

  res.json({
    data: enrichedProducts,
    meta: {
      limit,
      offset,
      returned: enrichedProducts.length,
      queryCount,
      durationMs: Number(durationMs.toFixed(3))
    }
  });
});

router.get('/:id', (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: 'Invalid product ID' });
  }

  const product = db.prepare(`
    SELECT
      p.id,
      p.name,
      p.description,
      p.price,
      p.stock,
      c.id AS category_id,
      c.name AS category_name,
      AVG(r.rating) AS average_rating,
      COUNT(r.id) AS review_count
    FROM products p
    JOIN categories c ON c.id = p.category_id
    LEFT JOIN reviews r ON r.product_id = p.id
    WHERE p.id = ?
    GROUP BY p.id
  `).get(id);

  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  res.json({ data: product });
});

module.exports = router;
