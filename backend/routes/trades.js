var express = require('express');
var Trade = require('../models/trade');
var authMiddleware = require('../middleware/auth');
var validators = require('../utils/validators');
var tradingSimulation = require('../services/tradingSimulation');
var activityLogger = require('../utils/activityLogger');

var router = express.Router();

function parseSide(side) {
  if (typeof side !== 'string') {
    return '';
  }

  var normalized = side.trim().toLowerCase();
  return normalized === 'buy' || normalized === 'sell' ? normalized : '';
}

function parseStatus(status) {
  if (typeof status !== 'string') {
    return '';
  }

  var normalized = status.trim().toLowerCase();
  return normalized === 'pending' || normalized === 'executed' || normalized === 'cancelled'
    ? normalized
    : '';
}

function parseLimit(value, fallback, max) {
  var parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return fallback;
  }

  return Math.min(parsed, max);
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

function canViewTrade(trade, req) {
  return req.user.role === 'admin' || String(trade.user) === String(req.user.id);
}

router.use(authMiddleware.authenticate);

router.post('/execute', async function (req, res) {
  try {
    var side = parseSide(req.body.side);
    var quantity = validators.toPositiveInteger(req.body.quantity);
    var requestedPrice = req.body.requestedPrice === undefined
      ? null
      : validators.toNonNegativeNumber(req.body.requestedPrice);

    var validationErrors = validators.collectValidationErrors([
      {
        valid: validators.isNonEmptyString(req.body.productId, 6, 80),
        message: 'productId is required.'
      },
      {
        valid: Boolean(side),
        message: 'side must be buy or sell.'
      },
      {
        valid: quantity !== null,
        message: 'quantity must be a positive integer.'
      },
      {
        valid: req.body.requestedPrice === undefined || requestedPrice !== null,
        message: 'requestedPrice must be a non-negative number when provided.'
      }
    ]);

    if (validationErrors.length > 0) {
      return res.status(400).json({ message: 'Validation failed.', errors: validationErrors });
    }

    var result = await tradingSimulation.executeInstantTrade({
      userId: req.user.id,
      productId: req.body.productId,
      side: side,
      quantity: quantity,
      requestedPrice: requestedPrice,
      note: req.body.note
    });

    await activityLogger.logActivity({
      actor: req.user.id,
      actorEmail: req.user.email,
      action: 'TRADE_EXECUTED',
      targetType: 'trade',
      targetId: result.trade.id,
      message: 'User executed instant trade.',
      metadata: {
        side: result.trade.side,
        quantity: result.trade.quantity,
        sku: result.trade.sku,
        executedPrice: result.trade.executedPrice
      }
    });

    return res.status(201).json({
      trade: result.trade,
      portfolio: result.portfolio
    });
  } catch (err) {
    var apiError = parseApiError(err, 'Failed to execute trade.');
    return res.status(apiError.status).json({ message: apiError.message });
  }
});

router.post('/', async function (req, res) {
  try {
    var side = parseSide(req.body.side);
    var quantity = validators.toPositiveInteger(req.body.quantity);
    var requestedPrice = req.body.requestedPrice === undefined
      ? null
      : validators.toNonNegativeNumber(req.body.requestedPrice);

    var validationErrors = validators.collectValidationErrors([
      {
        valid: validators.isNonEmptyString(req.body.productId, 6, 80),
        message: 'productId is required.'
      },
      {
        valid: Boolean(side),
        message: 'side must be buy or sell.'
      },
      {
        valid: quantity !== null,
        message: 'quantity must be a positive integer.'
      },
      {
        valid: req.body.requestedPrice === undefined || requestedPrice !== null,
        message: 'requestedPrice must be a non-negative number when provided.'
      }
    ]);

    if (validationErrors.length > 0) {
      return res.status(400).json({ message: 'Validation failed.', errors: validationErrors });
    }

    var trade = await tradingSimulation.createPendingTrade({
      userId: req.user.id,
      productId: req.body.productId,
      side: side,
      quantity: quantity,
      requestedPrice: requestedPrice,
      note: req.body.note
    });

    await activityLogger.logActivity({
      actor: req.user.id,
      actorEmail: req.user.email,
      action: 'TRADE_CREATED',
      targetType: 'trade',
      targetId: trade.id,
      message: 'User created pending trade.',
      metadata: {
        side: trade.side,
        quantity: trade.quantity,
        sku: trade.sku
      }
    });

    return res.status(201).json({ trade: trade });
  } catch (err) {
    var apiError = parseApiError(err, 'Failed to create trade.');
    return res.status(apiError.status).json({ message: apiError.message });
  }
});

router.get('/mine', async function (req, res) {
  try {
    var limit = parseLimit(req.query.limit, 100, 500);
    var filters = { user: req.user.id };

    var status = parseStatus(req.query.status);
    if (status) {
      filters.status = status;
    }

    var side = parseSide(req.query.side);
    if (side) {
      filters.side = side;
    }

    var trades = await Trade.find(filters)
      .populate('product', 'name sku imageUrl category price')
      .sort({ createdAt: -1 })
      .limit(limit);

    return res.json({ trades: trades });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch your trades.' });
  }
});

router.get('/:id', async function (req, res) {
  try {
    var trade = await Trade.findById(req.params.id)
      .populate('user', 'name email role')
      .populate('product', 'name sku imageUrl category price');

    if (!trade) {
      return res.status(404).json({ message: 'Trade not found.' });
    }

    if (!canViewTrade(trade, req)) {
      return res.status(403).json({ message: 'You do not have permission for this trade.' });
    }

    return res.json({ trade: trade });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch trade.' });
  }
});

router.put('/:id', async function (req, res) {
  try {
    var side = req.body.side === undefined ? undefined : parseSide(req.body.side);
    var quantity = req.body.quantity === undefined ? undefined : validators.toPositiveInteger(req.body.quantity);

    var validationErrors = validators.collectValidationErrors([
      {
        valid: req.body.side === undefined || Boolean(side),
        message: 'side must be buy or sell.'
      },
      {
        valid: req.body.quantity === undefined || quantity !== null,
        message: 'quantity must be a positive integer.'
      },
      {
        valid: req.body.productId === undefined || validators.isNonEmptyString(req.body.productId, 6, 80),
        message: 'productId must be valid when provided.'
      }
    ]);

    if (validationErrors.length > 0) {
      return res.status(400).json({ message: 'Validation failed.', errors: validationErrors });
    }

    var trade = await tradingSimulation.updatePendingTrade({
      tradeId: req.params.id,
      actorUserId: req.user.id,
      isAdmin: req.user.role === 'admin',
      side: side,
      quantity: quantity,
      productId: req.body.productId,
      note: req.body.note
    });

    await activityLogger.logActivity({
      actor: req.user.id,
      actorEmail: req.user.email,
      action: 'TRADE_UPDATED',
      targetType: 'trade',
      targetId: trade.id,
      message: 'Pending trade updated.'
    });

    return res.json({ trade: trade });
  } catch (err) {
    var apiError = parseApiError(err, 'Failed to update trade.');
    return res.status(apiError.status).json({ message: apiError.message });
  }
});

router.patch('/:id/execute', async function (req, res) {
  try {
    var result = await tradingSimulation.executePendingTrade({
      tradeId: req.params.id,
      actorUserId: req.user.id,
      isAdmin: req.user.role === 'admin'
    });

    await activityLogger.logActivity({
      actor: req.user.id,
      actorEmail: req.user.email,
      action: 'TRADE_EXECUTED',
      targetType: 'trade',
      targetId: result.trade.id,
      message: 'Pending trade executed.'
    });

    return res.json({
      trade: result.trade,
      portfolio: result.portfolio
    });
  } catch (err) {
    var apiError = parseApiError(err, 'Failed to execute trade.');
    return res.status(apiError.status).json({ message: apiError.message });
  }
});

router.patch('/:id/cancel', async function (req, res) {
  try {
    var trade = await tradingSimulation.cancelPendingTrade({
      tradeId: req.params.id,
      actorUserId: req.user.id,
      isAdmin: req.user.role === 'admin',
      note: req.body.note
    });

    await activityLogger.logActivity({
      actor: req.user.id,
      actorEmail: req.user.email,
      action: 'TRADE_CANCELLED',
      targetType: 'trade',
      targetId: trade.id,
      message: 'Pending trade cancelled.'
    });

    return res.json({ trade: trade });
  } catch (err) {
    var apiError = parseApiError(err, 'Failed to cancel trade.');
    return res.status(apiError.status).json({ message: apiError.message });
  }
});

router.delete('/:id', async function (req, res) {
  try {
    await tradingSimulation.deleteTrade({
      tradeId: req.params.id,
      actorUserId: req.user.id,
      isAdmin: req.user.role === 'admin'
    });

    await activityLogger.logActivity({
      actor: req.user.id,
      actorEmail: req.user.email,
      action: 'TRADE_DELETED',
      targetType: 'trade',
      targetId: req.params.id,
      message: 'Trade deleted.'
    });

    return res.json({ message: 'Trade deleted successfully.' });
  } catch (err) {
    var apiError = parseApiError(err, 'Failed to delete trade.');
    return res.status(apiError.status).json({ message: apiError.message });
  }
});

router.get('/', authMiddleware.requireRole('admin'), async function (req, res) {
  try {
    var limit = parseLimit(req.query.limit, 200, 1000);
    var filters = {};

    var status = parseStatus(req.query.status);
    if (status) {
      filters.status = status;
    }

    var side = parseSide(req.query.side);
    if (side) {
      filters.side = side;
    }

    if (validators.isNonEmptyString(req.query.userId, 6, 80)) {
      filters.user = req.query.userId;
    }

    var trades = await Trade.find(filters)
      .populate('user', 'name email role')
      .populate('product', 'name sku imageUrl category price')
      .sort({ createdAt: -1 })
      .limit(limit);

    return res.json({ trades: trades });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch trades.' });
  }
});

module.exports = router;
