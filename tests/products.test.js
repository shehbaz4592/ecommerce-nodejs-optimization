const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const testDirectory = fs.mkdtempSync(
  path.join(os.tmpdir(), 'ecommerce-ci-test-')
);

process.env.DB_PATH = path.join(testDirectory, 'test.db');

const app = require('../src/app');
const db = require('../src/database/db');

let server;
let baseUrl;

before(async () => {
  db.prepare('INSERT INTO categories (id, name) VALUES (?, ?)')
    .run(1, 'Electronics');

  db.prepare(`
    INSERT INTO products
      (id, name, description, price, stock, category_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(1, 'Test Laptop', 'Test product', 999.99, 10, 1,
    '2026-01-01');

  db.prepare(`
    INSERT INTO reviews (product_id, rating)
    VALUES (?, ?), (?, ?)
  `).run(1, 5, 1, 4);

  server = app.listen(0);

  await new Promise(resolve => server.once('listening', resolve));

  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
  });

  db.close();
  fs.rmSync(testDirectory, { recursive: true, force: true });
});

test('health endpoint returns HTTP 200', async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.status, 'ok');
});

test('product listing returns product data', async () => {
  const response = await fetch(`${baseUrl}/api/products`);
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.data.length, 1);
  assert.equal(body.data[0].name, 'Test Laptop');
  assert.equal(body.data[0].category.name, 'Electronics');
  assert.equal(body.data[0].averageRating, 4.5);
  assert.equal(body.data[0].reviewCount, 2);
});

test('pagination respects the requested limit and offset', async () => {
  const response = await fetch(
    `${baseUrl}/api/products?limit=1&offset=0`
  );
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.meta.limit, 1);
  assert.equal(body.meta.offset, 0);
  assert.equal(body.meta.returned, 1);
});

test('invalid product ID returns HTTP 400', async () => {
  const response = await fetch(`${baseUrl}/api/products/abc`);
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.error, 'Invalid product ID');
});

test('missing product returns HTTP 404', async () => {
  const response = await fetch(`${baseUrl}/api/products/999`);
  const body = await response.json();

  assert.equal(response.status, 404);
  assert.equal(body.error, 'Product not found');
});

test('unknown route returns HTTP 404', async () => {
  const response = await fetch(`${baseUrl}/api/unknown`);

  assert.equal(response.status, 404);
});
