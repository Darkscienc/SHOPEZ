var express = require('express');
var router = express.Router();

router.get('/', function (req, res) {
  res.json({
    message: 'Shopez API is running.',
    docs: {
      auth: '/api/auth',
      products: '/api/products',
      cart: '/api/cart',
      orders: '/api/orders',
      admin: '/api/admin',
      users: '/api/users',
      market: '/api/market',
      trades: '/api/trades',
      portfolio: '/api/portfolio'
    }
  });
});

router.get('/health', function (req, res) {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
