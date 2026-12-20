const express = require('express');
const productsRouter = require('./routes/products');

const app = express();

app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    application: 'Node.js E-commerce API'
  });
});

app.use('/api/products', productsRouter);

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

module.exports = app;
