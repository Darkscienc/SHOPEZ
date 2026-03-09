var express = require('express');
var User = require('../models/user');
var Product = require('../models/product');
var Order = require('../models/order');
var Trade = require('../models/trade');
var Portfolio = require('../models/portfolio');
var Activity = require('../models/Activity');
var authMiddleware = require('../middleware/auth');

var router = express.Router();

router.use(authMiddleware.authenticate);
router.use(authMiddleware.requireRole('admin'));

router.get('/summary', async function (req, res) {
  try {
    var results = await Promise.all([
      User.countDocuments(),
      Product.countDocuments(),
      Order.countDocuments({ status: 'pending' }),
      Order.countDocuments({ status: 'paid' }),
      Order.countDocuments({ status: 'shipped' }),
      Order.countDocuments({ status: 'delivered' }),
      Trade.countDocuments(),
      Trade.countDocuments({ status: 'pending' }),
      Trade.countDocuments({ status: 'executed' }),
      Trade.countDocuments({ status: 'cancelled' }),
      Portfolio.countDocuments()
    ]);

    return res.json({
      users: results[0],
      products: results[1],
      pendingOrders: results[2],
      paidOrders: results[3],
      shippedOrders: results[4],
      deliveredOrders: results[5],
      trades: results[6],
      pendingTrades: results[7],
      executedTrades: results[8],
      cancelledTrades: results[9],
      portfolios: results[10]
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch admin summary.' });
  }
});

router.get('/activities', async function (req, res) {
  try {
    var limit = Math.min(Math.max(Number(req.query.limit) || 40, 1), 100);
    var activities = await Activity.find({})
      .populate('actor', 'name email role')
      .sort({ createdAt: -1 })
      .limit(limit);

    return res.json({ activities: activities });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch activity logs.' });
  }
});

module.exports = router;
