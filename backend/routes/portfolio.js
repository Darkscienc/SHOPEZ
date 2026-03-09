var express = require('express');
var Portfolio = require('../models/portfolio');
var User = require('../models/user');
var authMiddleware = require('../middleware/auth');
var validators = require('../utils/validators');
var tradingSimulation = require('../services/tradingSimulation');
var activityLogger = require('../utils/activityLogger');

var router = express.Router();

function parseLimit(value, fallback, max) {
  var parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return fallback;
  }

  return Math.min(parsed, max);
}

function parseBalanceDirection(value) {
  if (typeof value !== 'string') {
    return '';
  }

  var direction = value.trim().toLowerCase();
  return direction === 'credit' || direction === 'debit' ? direction : '';
}

async function userExists(userId) {
  var user = await User.findById(userId).select('_id');
  return Boolean(user);
}

function parseApiError(err, fallbackMessage) {
  if (err && err.statusCode && err.message) {
    return {
      status: err.statusCode,
      message: err.message
    };
  }

  return {
    status: 500,
    message: fallbackMessage
  };
}

router.use(authMiddleware.authenticate);

router.post('/', async function (req, res) {
  try {
    var targetUserId = req.user.id;
    if (req.body.userId !== undefined) {
      if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Only admin can create portfolio for another user.' });
      }
      targetUserId = req.body.userId;
    }

    if (!validators.isNonEmptyString(targetUserId, 6, 80)) {
      return res.status(400).json({ message: 'A valid userId is required.' });
    }

    if (!(await userExists(targetUserId))) {
      return res.status(404).json({ message: 'User not found.' });
    }

    var initialBalance = req.body.initialBalance === undefined
      ? undefined
      : validators.toNonNegativeNumber(req.body.initialBalance);

    if (req.body.initialBalance !== undefined && initialBalance === null) {
      return res.status(400).json({ message: 'initialBalance must be a non-negative number.' });
    }

    var portfolio = await tradingSimulation.createPortfolio({
      userId: targetUserId,
      initialBalance: initialBalance
    });
    await portfolio.populate('user', 'name email role');
    await portfolio.populate('holdings.product', 'name sku price imageUrl category');

    await activityLogger.logActivity({
      actor: req.user.id,
      actorEmail: req.user.email,
      action: 'PORTFOLIO_CREATED',
      targetType: 'portfolio',
      targetId: portfolio.id,
      message: 'Portfolio created.',
      metadata: {
        userId: targetUserId,
        initialBalance: portfolio.virtualBalance
      }
    });

    return res.status(201).json({ portfolio: portfolio });
  } catch (err) {
    var apiError = parseApiError(err, 'Failed to create portfolio.');
    return res.status(apiError.status).json({ message: apiError.message });
  }
});

router.get('/mine', async function (req, res) {
  try {
    var portfolio = await tradingSimulation.getPortfolioSnapshot(req.user.id);
    await portfolio.populate('holdings.product', 'name sku price imageUrl category');
    return res.json({ portfolio: portfolio });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch your portfolio.' });
  }
});

router.put('/mine/balance', async function (req, res) {
  try {
    var direction = parseBalanceDirection(req.body.direction);
    var amount = validators.toNonNegativeNumber(req.body.amount);

    var validationErrors = validators.collectValidationErrors([
      {
        valid: Boolean(direction),
        message: 'direction must be credit or debit.'
      },
      {
        valid: amount !== null && Number(amount) > 0,
        message: 'amount must be a positive number.'
      }
    ]);

    if (validationErrors.length > 0) {
      return res.status(400).json({ message: 'Validation failed.', errors: validationErrors });
    }

    var portfolio = await tradingSimulation.adjustVirtualBalance({
      userId: req.user.id,
      direction: direction,
      amount: amount
    });
    await portfolio.populate('holdings.product', 'name sku price imageUrl category');

    await activityLogger.logActivity({
      actor: req.user.id,
      actorEmail: req.user.email,
      action: 'PORTFOLIO_BALANCE_UPDATED',
      targetType: 'portfolio',
      targetId: portfolio.id,
      message: 'User adjusted virtual balance.',
      metadata: { direction: direction, amount: amount }
    });

    return res.json({ portfolio: portfolio });
  } catch (err) {
    var apiError = parseApiError(err, 'Failed to update virtual balance.');
    return res.status(apiError.status).json({ message: apiError.message });
  }
});

router.delete('/mine', async function (req, res) {
  try {
    await tradingSimulation.deletePortfolio({ userId: req.user.id });

    await activityLogger.logActivity({
      actor: req.user.id,
      actorEmail: req.user.email,
      action: 'PORTFOLIO_DELETED',
      targetType: 'portfolio',
      targetId: req.user.id,
      message: 'User deleted own portfolio.'
    });

    return res.json({ message: 'Portfolio deleted successfully.' });
  } catch (err) {
    var apiError = parseApiError(err, 'Failed to delete portfolio.');
    return res.status(apiError.status).json({ message: apiError.message });
  }
});

router.get('/', authMiddleware.requireRole('admin'), async function (req, res) {
  try {
    var limit = parseLimit(req.query.limit, 200, 1000);
    var filter = {};
    if (validators.isNonEmptyString(req.query.userId, 6, 80)) {
      filter.user = req.query.userId;
    }

    var portfolios = await Portfolio.find(filter)
      .populate('user', 'name email role')
      .populate('holdings.product', 'name sku price imageUrl category')
      .sort({ updatedAt: -1 })
      .limit(limit);

    return res.json({ portfolios: portfolios });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch portfolios.' });
  }
});

router.get('/:userId', authMiddleware.requireRole('admin'), async function (req, res) {
  try {
    if (!(await userExists(req.params.userId))) {
      return res.status(404).json({ message: 'User not found.' });
    }

    var portfolio = await tradingSimulation.getPortfolioSnapshot(req.params.userId);
    await portfolio.populate('user', 'name email role');
    await portfolio.populate('holdings.product', 'name sku price imageUrl category');

    return res.json({ portfolio: portfolio });
  } catch (err) {
    var apiError = parseApiError(err, 'Failed to fetch portfolio.');
    return res.status(apiError.status).json({ message: apiError.message });
  }
});

router.put('/:userId/balance', authMiddleware.requireRole('admin'), async function (req, res) {
  try {
    if (!(await userExists(req.params.userId))) {
      return res.status(404).json({ message: 'User not found.' });
    }

    var direction = parseBalanceDirection(req.body.direction);
    var amount = validators.toNonNegativeNumber(req.body.amount);
    var validationErrors = validators.collectValidationErrors([
      {
        valid: Boolean(direction),
        message: 'direction must be credit or debit.'
      },
      {
        valid: amount !== null && Number(amount) > 0,
        message: 'amount must be a positive number.'
      }
    ]);

    if (validationErrors.length > 0) {
      return res.status(400).json({ message: 'Validation failed.', errors: validationErrors });
    }

    var portfolio = await tradingSimulation.adjustVirtualBalance({
      userId: req.params.userId,
      direction: direction,
      amount: amount
    });
    await portfolio.populate('user', 'name email role');
    await portfolio.populate('holdings.product', 'name sku price imageUrl category');

    await activityLogger.logActivity({
      actor: req.user.id,
      actorEmail: req.user.email,
      action: 'ADMIN_UPDATED_PORTFOLIO_BALANCE',
      targetType: 'portfolio',
      targetId: portfolio.id,
      message: 'Admin adjusted user virtual balance.',
      metadata: {
        userId: req.params.userId,
        direction: direction,
        amount: amount
      }
    });

    return res.json({ portfolio: portfolio });
  } catch (err) {
    var apiError = parseApiError(err, 'Failed to update portfolio balance.');
    return res.status(apiError.status).json({ message: apiError.message });
  }
});

router.delete('/:userId', authMiddleware.requireRole('admin'), async function (req, res) {
  try {
    if (!(await userExists(req.params.userId))) {
      return res.status(404).json({ message: 'User not found.' });
    }

    await tradingSimulation.deletePortfolio({ userId: req.params.userId });
    await activityLogger.logActivity({
      actor: req.user.id,
      actorEmail: req.user.email,
      action: 'ADMIN_DELETED_PORTFOLIO',
      targetType: 'portfolio',
      targetId: req.params.userId,
      message: 'Admin deleted user portfolio.'
    });
    return res.json({ message: 'Portfolio deleted successfully.' });
  } catch (err) {
    var apiError = parseApiError(err, 'Failed to delete portfolio.');
    return res.status(apiError.status).json({ message: apiError.message });
  }
});

module.exports = router;
