var express = require('express');
var Product = require('../models/product');
var authMiddleware = require('../middleware/auth');
var validators = require('../utils/validators');
var activityLogger = require('../utils/activityLogger');

var router = express.Router();

router.get('/', async function (req, res) {
  try {
    var search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    var category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    var activeOnly = req.query.activeOnly === 'true';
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

    var products = await Product.find(filter).sort({ createdAt: -1 });
    return res.json({ products: products });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch products.' });
  }
});

router.get('/:id', async function (req, res) {
  try {
    var product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    return res.json({ product: product });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch product.' });
  }
});

router.post('/', authMiddleware.authenticate, authMiddleware.requireRole('admin'), async function (req, res) {
  try {
    var sku = validators.normalizeSku(req.body.sku);
    var price = validators.toNonNegativeNumber(req.body.price);
    var inventory = validators.toNonNegativeNumber(req.body.inventory);

    var validationErrors = validators.collectValidationErrors([
      {
        valid: validators.isNonEmptyString(req.body.name, 2, 140),
        message: 'Product name must be 2-140 characters.'
      },
      {
        valid: validators.isValidSku(sku),
        message: 'SKU must be 2-20 characters (A-Z, 0-9, dash, underscore).'
      },
      {
        valid: price !== null,
        message: 'Price must be a non-negative number.'
      },
      {
        valid: inventory !== null,
        message: 'Inventory must be a non-negative number.'
      }
    ]);

    if (validationErrors.length > 0) {
      return res.status(400).json({ message: 'Validation failed.', errors: validationErrors });
    }

    var existing = await Product.findOne({ sku: sku });
    if (existing) {
      return res.status(409).json({ message: 'SKU already exists.' });
    }

    var product = await Product.create({
      name: req.body.name.trim(),
      sku: sku,
      category: typeof req.body.category === 'string' ? req.body.category.trim() : 'General',
      description: typeof req.body.description === 'string' ? req.body.description.trim() : '',
      imageUrl: typeof req.body.imageUrl === 'string' ? req.body.imageUrl.trim() : '',
      price: price,
      inventory: inventory,
      isActive: req.body.isActive === undefined ? true : Boolean(req.body.isActive)
    });

    await activityLogger.logActivity({
      actor: req.user.id,
      actorEmail: req.user.email,
      action: 'PRODUCT_CREATED',
      targetType: 'product',
      targetId: product.id,
      message: 'Admin created product.',
      metadata: { sku: product.sku, name: product.name }
    });

    return res.status(201).json({ product: product });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to create product.' });
  }
});

router.put('/:id', authMiddleware.authenticate, authMiddleware.requireRole('admin'), async function (req, res) {
  try {
    var product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    if (req.body.name !== undefined) {
      if (!validators.isNonEmptyString(req.body.name, 2, 140)) {
        return res.status(400).json({ message: 'Product name must be 2-140 characters.' });
      }
      product.name = req.body.name.trim();
    }

    if (req.body.sku !== undefined) {
      var sku = validators.normalizeSku(req.body.sku);
      if (!validators.isValidSku(sku)) {
        return res.status(400).json({ message: 'Invalid SKU format.' });
      }

      var duplicate = await Product.findOne({ sku: sku, _id: { $ne: product._id } });
      if (duplicate) {
        return res.status(409).json({ message: 'SKU already exists.' });
      }
      product.sku = sku;
    }

    if (req.body.category !== undefined) {
      product.category = typeof req.body.category === 'string' ? req.body.category.trim() : 'General';
    }

    if (req.body.description !== undefined) {
      product.description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
    }

    if (req.body.imageUrl !== undefined) {
      product.imageUrl = typeof req.body.imageUrl === 'string' ? req.body.imageUrl.trim() : '';
    }

    if (req.body.price !== undefined) {
      var price = validators.toNonNegativeNumber(req.body.price);
      if (price === null) {
        return res.status(400).json({ message: 'Price must be a non-negative number.' });
      }
      product.price = price;
    }

    if (req.body.inventory !== undefined) {
      var inventory = validators.toNonNegativeNumber(req.body.inventory);
      if (inventory === null) {
        return res.status(400).json({ message: 'Inventory must be a non-negative number.' });
      }
      product.inventory = inventory;
    }

    if (req.body.isActive !== undefined) {
      product.isActive = Boolean(req.body.isActive);
    }

    await product.save();

    await activityLogger.logActivity({
      actor: req.user.id,
      actorEmail: req.user.email,
      action: 'PRODUCT_UPDATED',
      targetType: 'product',
      targetId: product.id,
      message: 'Admin updated product.'
    });

    return res.json({ product: product });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update product.' });
  }
});

router.delete('/:id', authMiddleware.authenticate, authMiddleware.requireRole('admin'), async function (req, res) {
  try {
    var product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    await product.deleteOne();

    await activityLogger.logActivity({
      actor: req.user.id,
      actorEmail: req.user.email,
      action: 'PRODUCT_DELETED',
      targetType: 'product',
      targetId: product.id,
      message: 'Admin deleted product.'
    });

    return res.json({ message: 'Product deleted successfully.' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to delete product.' });
  }
});

module.exports = router;
