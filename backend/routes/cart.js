var express = require('express');
var CartItem = require('../models/cartItem');
var Product = require('../models/product');
var authMiddleware = require('../middleware/auth');
var validators = require('../utils/validators');
var activityLogger = require('../utils/activityLogger');

var router = express.Router();

router.use(authMiddleware.authenticate);

async function getCartPayload(userId) {
  var items = await CartItem.find({ user: userId }).populate('product');
  var subtotal = 0;

  var mappedItems = items.map(function (item) {
    var product = item.product;
    var lineTotal = Number((item.quantity * product.price).toFixed(2));
    subtotal += lineTotal;

    return {
      id: item.id,
      quantity: item.quantity,
      lineTotal: lineTotal,
      product: product
    };
  });

  return {
    items: mappedItems,
    subtotal: Number(subtotal.toFixed(2))
  };
}

router.get('/', async function (req, res) {
  try {
    var payload = await getCartPayload(req.user.id);
    return res.json(payload);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch cart.' });
  }
});

router.post('/', async function (req, res) {
  try {
    var quantity = validators.toPositiveInteger(req.body.quantity);
    if (!req.body.productId || quantity === null) {
      return res.status(400).json({ message: 'productId and positive integer quantity are required.' });
    }

    var product = await Product.findById(req.body.productId);
    if (!product || !product.isActive) {
      return res.status(404).json({ message: 'Product not found or inactive.' });
    }
    if (product.inventory < quantity) {
      return res.status(400).json({ message: 'Not enough inventory available.' });
    }

    var cartItem = await CartItem.findOne({ user: req.user.id, product: product.id });
    if (cartItem) {
      var newQuantity = cartItem.quantity + quantity;
      if (newQuantity > product.inventory) {
        return res.status(400).json({ message: 'Requested quantity exceeds available inventory.' });
      }
      cartItem.quantity = newQuantity;
      await cartItem.save();
    } else {
      cartItem = await CartItem.create({
        user: req.user.id,
        product: product.id,
        quantity: quantity
      });
    }

    await activityLogger.logActivity({
      actor: req.user.id,
      actorEmail: req.user.email,
      action: 'CART_ITEM_ADDED',
      targetType: 'cart',
      targetId: cartItem.id,
      message: 'User added product to cart.',
      metadata: { productId: product.id, quantity: quantity }
    });

    var payload = await getCartPayload(req.user.id);
    return res.status(201).json(payload);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to add item to cart.' });
  }
});

router.put('/:id', async function (req, res) {
  try {
    var quantity = validators.toPositiveInteger(req.body.quantity);
    if (quantity === null) {
      return res.status(400).json({ message: 'Quantity must be a positive integer.' });
    }

    var cartItem = await CartItem.findOne({ _id: req.params.id, user: req.user.id }).populate('product');
    if (!cartItem) {
      return res.status(404).json({ message: 'Cart item not found.' });
    }
    if (quantity > cartItem.product.inventory) {
      return res.status(400).json({ message: 'Requested quantity exceeds available inventory.' });
    }

    cartItem.quantity = quantity;
    await cartItem.save();

    var payload = await getCartPayload(req.user.id);
    return res.json(payload);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update cart item.' });
  }
});

router.delete('/:id', async function (req, res) {
  try {
    var item = await CartItem.findOne({ _id: req.params.id, user: req.user.id });
    if (!item) {
      return res.status(404).json({ message: 'Cart item not found.' });
    }

    await item.deleteOne();
    var payload = await getCartPayload(req.user.id);
    return res.json(payload);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to remove cart item.' });
  }
});

router.delete('/', async function (req, res) {
  try {
    await CartItem.deleteMany({ user: req.user.id });
    return res.json({ items: [], subtotal: 0 });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to clear cart.' });
  }
});

module.exports = router;
