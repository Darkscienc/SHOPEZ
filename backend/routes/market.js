var express = require('express');
var Product = require('../models/product');
var authMiddleware = require('../middleware/auth');
var validators = require('../utils/validators');
var marketEngine = require('../utils/marketEngine');

var router = express.Router();

router.use(authMiddleware.authenticate, authMiddleware.requireRole('admin'));

function toPositiveIntegerWithin(value, fallback, max) {
  var parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return fallback;
  }

  return Math.min(parsed, max);
}

router.get('/', async function (req, res) {
  try {
    var search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    var category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    var activeOnly = req.query.activeOnly !== 'false';
    var limit = toPositiveIntegerWithin(req.query.limit, 200, 500);
    var filter = {};

    if (activeOnly) {
      filter.isActive = true;
    }

    if (search) {
      filter.$or = [
        { name: new RegExp(search, 'i') },
        { sku: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') }
      ];
    }

    if (category) {
      filter.category = new RegExp('^' + category + '$', 'i');
    }

    var products = await Product.find(filter).sort({ createdAt: -1 }).limit(limit);
    var now = new Date();
    var quotes = products.map(function (product) {
      return marketEngine.marketQuoteForProduct(product, now);
    });

    return res.json({
      asOf: now.toISOString(),
      quotes: quotes
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch market quotes.' });
  }
});

router.get('/:id', async function (req, res) {
  try {
    if (!validators.isNonEmptyString(req.params.id, 5, 80)) {
      return res.status(400).json({ message: 'Product id is required.' });
    }

    var product = await Product.findById(req.params.id);
    if (!product || !product.isActive) {
      return res.status(404).json({ message: 'Product not found or inactive.' });
    }

    var now = new Date();
    return res.json({
      asOf: now.toISOString(),
      quote: marketEngine.marketQuoteForProduct(product, now)
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch market quote.' });
  }
});

module.exports = router;
