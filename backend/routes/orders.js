var express = require('express');
var CartItem = require('../models/cartItem');
var Order = require('../models/order');
var Product = require('../models/product');
var authMiddleware = require('../middleware/auth');
var validators = require('../utils/validators');
var activityLogger = require('../utils/activityLogger');

var router = express.Router();

function roundMoney(value) {
  return Number(Number(value).toFixed(2));
}

router.use(authMiddleware.authenticate);

router.get('/my', async function (req, res) {
  try {
    var orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
    return res.json({ orders: orders });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch your orders.' });
  }
});

router.post('/checkout', async function (req, res) {
  try {
    var shippingAddress = typeof req.body.shippingAddress === 'string' ? req.body.shippingAddress.trim() : '';
    var paymentMethod = typeof req.body.paymentMethod === 'string' ? req.body.paymentMethod.trim() : '';

    var validationErrors = validators.collectValidationErrors([
      {
        valid: validators.isNonEmptyString(shippingAddress, 8, 300),
        message: 'Shipping address must be between 8 and 300 characters.'
      },
      {
        valid: validators.isNonEmptyString(paymentMethod, 3, 80),
        message: 'Payment method is required.'
      }
    ]);

    if (validationErrors.length > 0) {
      return res.status(400).json({ message: 'Validation failed.', errors: validationErrors });
    }

    var cartItems = await CartItem.find({ user: req.user.id }).populate('product');
    if (!cartItems.length) {
      return res.status(400).json({ message: 'Cart is empty.' });
    }

    var subtotal = 0;
    var orderItems = [];

    for (var i = 0; i < cartItems.length; i += 1) {
      var cartItem = cartItems[i];
      var product = cartItem.product;

      if (!product || !product.isActive) {
        return res.status(400).json({ message: 'One or more products are unavailable.' });
      }
      if (product.inventory < cartItem.quantity) {
        return res.status(400).json({ message: 'Insufficient inventory for ' + product.name + '.' });
      }

      product.inventory -= cartItem.quantity;
      await product.save();

      var itemTotal = roundMoney(product.price * cartItem.quantity);
      subtotal += itemTotal;
      orderItems.push({
        product: product.id,
        name: product.name,
        sku: product.sku,
        price: product.price,
        quantity: cartItem.quantity
      });
    }

    subtotal = roundMoney(subtotal);

    var order = await Order.create({
      user: req.user.id,
      items: orderItems,
      subtotal: subtotal,
      shippingAddress: shippingAddress,
      paymentMethod: paymentMethod,
      status: 'pending'
    });

    await CartItem.deleteMany({ user: req.user.id });

    await activityLogger.logActivity({
      actor: req.user.id,
      actorEmail: req.user.email,
      action: 'ORDER_CREATED',
      targetType: 'order',
      targetId: order.id,
      message: 'User checked out cart and created an order.',
      metadata: { subtotal: subtotal, itemCount: orderItems.length }
    });

    return res.status(201).json({ order: order });
  } catch (err) {
    return res.status(500).json({ message: 'Checkout failed.' });
  }
});

router.get('/', authMiddleware.requireRole('admin'), async function (req, res) {
  try {
    var status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    var filter = {};
    if (status) {
      filter.status = status;
    }

    var orders = await Order.find(filter)
      .populate('user', 'name email role')
      .sort({ createdAt: -1 });

    return res.json({ orders: orders });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch orders.' });
  }
});

router.patch('/:id/status', authMiddleware.requireRole('admin'), async function (req, res) {
  try {
    var nextStatus = typeof req.body.status === 'string' ? req.body.status.trim().toLowerCase() : '';
    var allowedStatuses = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'];
    if (allowedStatuses.indexOf(nextStatus) === -1) {
      return res.status(400).json({ message: 'Invalid order status.' });
    }

    var order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    order.status = nextStatus;
    await order.save();

    await activityLogger.logActivity({
      actor: req.user.id,
      actorEmail: req.user.email,
      action: 'ORDER_STATUS_UPDATED',
      targetType: 'order',
      targetId: order.id,
      message: 'Admin updated order status.',
      metadata: { status: nextStatus }
    });

    return res.json({ order: order });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update order status.' });
  }
});

module.exports = router;
