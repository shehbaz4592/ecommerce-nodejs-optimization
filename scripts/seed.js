const db = require('../src/database/db');

console.log('Preparing e-commerce sample database...');

db.exec(`
  DELETE FROM reviews;
  DELETE FROM products;
  DELETE FROM categories;
`);

const categories = [
  'Electronics',
  'Fashion',
  'Home & Kitchen',
  'Books',
  'Sports',
  'Beauty',
  'Toys',
  'Furniture',
  'Groceries',
  'Accessories'
];

const insertCategory = db.prepare(
  'INSERT INTO categories (name) VALUES (?)'
);

const insertProduct = db.prepare(`
  INSERT INTO products
    (name, description, price, stock, category_id, created_at)
  VALUES (?, ?, ?, ?, ?, ?)
`);

const insertReview = db.prepare(`
  INSERT INTO reviews (product_id, rating)
  VALUES (?, ?)
`);

const seed = db.transaction(() => {
  categories.forEach(name => insertCategory.run(name));

  for (let i = 1; i <= 5000; i++) {
    const categoryId = ((i - 1) % categories.length) + 1;

    insertProduct.run(
      `Product ${i}`,
      `Description for e-commerce product ${i}`,
      Number((99 + (i % 9000) * 1.25).toFixed(2)),
      (i * 7) % 100,
      categoryId,
      new Date(Date.UTC(2025, 0, 1 + (i % 365))).toISOString()
    );

    for (let review = 0; review < 3; review++) {
      insertReview.run(i, ((i + review) % 5) + 1);
    }
  }
});

seed();

console.log('Seed completed successfully.');
console.log('Categories:', db.prepare('SELECT COUNT(*) AS count FROM categories').get().count);
console.log('Products:', db.prepare('SELECT COUNT(*) AS count FROM products').get().count);
console.log('Reviews:', db.prepare('SELECT COUNT(*) AS count FROM reviews').get().count);

db.close();
