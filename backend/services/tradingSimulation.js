var mongoose = require('mongoose');
var Product = require('../models/product');
var Portfolio = require('../models/portfolio');
var Trade = require('../models/trade');
var marketEngine = require('../utils/marketEngine');

function createHttpError(statusCode, message) {
  var error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function isTransactionNotSupportedError(err) {
  if (!err || typeof err.message !== 'string') {
    return false;
  }

  return err.message.indexOf('Transaction numbers are only allowed') !== -1 ||
    err.message.indexOf('does not support retryable writes') !== -1;
}

async function runInSession(work) {
  var session = await mongoose.startSession();
  try {
    session.startTransaction();
    var result = await work(session);
    await session.commitTransaction();
    return result;
  } catch (err) {
    try {
      await session.abortTransaction();
    } catch (abortErr) {
      // Ignore abort errors.
    }

    if (isTransactionNotSupportedError(err)) {
      return work(null);
    }

    throw err;
  } finally {
    await session.endSession();
  }
}

function toObjectIdString(value) {
  return String(value);
}

function toRoundedMoney(value) {
  return marketEngine.roundMoney(value);
}

function getDefaultVirtualBalance() {
  var configured = Number(process.env.DEFAULT_VIRTUAL_BALANCE);
  if (Number.isFinite(configured) && configured >= 0) {
    return toRoundedMoney(configured);
  }

  return 10000;
}

function findHoldingIndex(holdings, productId) {
  var productIdText = toObjectIdString(productId);
  return holdings.findIndex(function (holding) {
    return toObjectIdString(holding.product) === productIdText;
  });
}

async function getPortfolioByUserId(userId, session) {
  var query = Portfolio.findOne({ user: userId });
  if (session) {
    query.session(session);
  }
  return query;
}

async function getOrCreatePortfolio(userId, session) {
  var portfolio = await getPortfolioByUserId(userId, session);
  if (portfolio) {
    return portfolio;
  }

  portfolio = new Portfolio({
    user: userId,
    virtualBalance: getDefaultVirtualBalance()
  });

  if (session) {
    await portfolio.save({ session: session });
  } else {
    await portfolio.save();
  }
  return portfolio;
}

async function refreshPortfolioMetrics(portfolio, session) {
  var holdings = portfolio.holdings || [];
  var productIds = holdings.map(function (holding) {
    return holding.product;
  });

  var marketPriceMap = {};
  if (productIds.length > 0) {
    var productsQuery = Product.find({ _id: { $in: productIds } });
    if (session) {
      productsQuery.session(session);
    }
    var products = await productsQuery;
    var now = new Date();

    products.forEach(function (product) {
      var quote = marketEngine.marketQuoteForProduct(product, now);
      marketPriceMap[toObjectIdString(product._id)] = quote.marketPrice;
    });
  }

  var totalHoldingsValue = 0;
  var totalUnrealizedPnl = 0;

  holdings.forEach(function (holding) {
    var key = toObjectIdString(holding.product);
    var marketPrice = marketPriceMap[key];
    if (!Number.isFinite(marketPrice)) {
      marketPrice = Number(holding.lastPrice || holding.avgBuyPrice || 0);
    }

    holding.marketPrice = toRoundedMoney(marketPrice);
    holding.marketValue = toRoundedMoney(holding.quantity * holding.marketPrice);
    holding.unrealizedPnl = toRoundedMoney((holding.marketPrice - holding.avgBuyPrice) * holding.quantity);

    totalHoldingsValue += holding.marketValue;
    totalUnrealizedPnl += holding.unrealizedPnl;
  });

  portfolio.totalHoldingsValue = toRoundedMoney(totalHoldingsValue);
  portfolio.totalUnrealizedPnl = toRoundedMoney(totalUnrealizedPnl);
  portfolio.netWorth = toRoundedMoney(portfolio.virtualBalance + totalHoldingsValue);
  portfolio.lastUpdatedAt = new Date();

  return portfolio;
}

function ensureTradePermission(trade, actorUserId, isAdmin) {
  if (isAdmin) {
    return;
  }

  if (toObjectIdString(trade.user) !== toObjectIdString(actorUserId)) {
    throw createHttpError(403, 'You do not have permission for this trade.');
  }
}

function applyExecutedTradeToPortfolio(portfolio, product, side, quantity, unitPrice) {
  var holdings = portfolio.holdings || [];
  var holdingIndex = findHoldingIndex(holdings, product._id);
  var totalAmount = toRoundedMoney(quantity * unitPrice);

  if (side === 'buy') {
    if (portfolio.virtualBalance < totalAmount) {
      throw createHttpError(400, 'Insufficient virtual balance for this buy trade.');
    }

    if (holdingIndex === -1) {
      holdings.push({
        product: product._id,
        sku: product.sku,
        name: product.name,
        quantity: quantity,
        avgBuyPrice: toRoundedMoney(unitPrice),
        lastPrice: toRoundedMoney(unitPrice),
        marketPrice: toRoundedMoney(unitPrice),
        marketValue: toRoundedMoney(quantity * unitPrice),
        unrealizedPnl: 0
      });
    } else {
      var existingHolding = holdings[holdingIndex];
      var totalCostBefore = toRoundedMoney(existingHolding.avgBuyPrice * existingHolding.quantity);
      var nextQuantity = existingHolding.quantity + quantity;
      var nextTotalCost = toRoundedMoney(totalCostBefore + totalAmount);

      existingHolding.quantity = nextQuantity;
      existingHolding.avgBuyPrice = toRoundedMoney(nextTotalCost / nextQuantity);
      existingHolding.lastPrice = toRoundedMoney(unitPrice);
      existingHolding.sku = product.sku;
      existingHolding.name = product.name;
    }

    portfolio.virtualBalance = toRoundedMoney(portfolio.virtualBalance - totalAmount);
  } else {
    if (holdingIndex === -1) {
      throw createHttpError(400, 'Cannot sell item not present in portfolio holdings.');
    }

    var sellHolding = holdings[holdingIndex];
    if (sellHolding.quantity < quantity) {
      throw createHttpError(400, 'Insufficient holding quantity for this sell trade.');
    }

    sellHolding.quantity -= quantity;
    sellHolding.lastPrice = toRoundedMoney(unitPrice);
    sellHolding.sku = product.sku;
    sellHolding.name = product.name;
    portfolio.virtualBalance = toRoundedMoney(portfolio.virtualBalance + totalAmount);

    if (sellHolding.quantity <= 0) {
      holdings.splice(holdingIndex, 1);
    }
  }

  return totalAmount;
}

async function createPendingTrade(payload) {
  var product = await Product.findById(payload.productId);
  if (!product || !product.isActive) {
    throw createHttpError(404, 'Product not found or inactive.');
  }

  var requestedPrice = payload.requestedPrice;
  if (!Number.isFinite(requestedPrice) || requestedPrice <= 0) {
    requestedPrice = marketEngine.marketQuoteForProduct(product, new Date()).marketPrice;
  }

  var trade = await Trade.create({
    user: payload.userId,
    product: product._id,
    sku: product.sku,
    name: product.name,
    side: payload.side,
    quantity: payload.quantity,
    requestedPrice: toRoundedMoney(requestedPrice),
    status: 'pending',
    note: payload.note || '',
    requestedAt: new Date()
  });

  return trade;
}

async function updatePendingTrade(payload) {
  var trade = await Trade.findById(payload.tradeId);
  if (!trade) {
    throw createHttpError(404, 'Trade not found.');
  }

  ensureTradePermission(trade, payload.actorUserId, payload.isAdmin);
  if (trade.status !== 'pending') {
    throw createHttpError(400, 'Only pending trades can be updated.');
  }

  if (payload.side !== undefined) {
    trade.side = payload.side;
  }

  if (payload.quantity !== undefined) {
    trade.quantity = payload.quantity;
  }

  if (payload.note !== undefined) {
    trade.note = String(payload.note || '').trim();
  }

  if (payload.productId !== undefined) {
    var nextProduct = await Product.findById(payload.productId);
    if (!nextProduct || !nextProduct.isActive) {
      throw createHttpError(404, 'Product not found or inactive.');
    }
    trade.product = nextProduct._id;
    trade.sku = nextProduct.sku;
    trade.name = nextProduct.name;

    var quote = marketEngine.marketQuoteForProduct(nextProduct, new Date());
    trade.requestedPrice = quote.marketPrice;
  }

  await trade.save();
  return trade;
}

async function executePendingTrade(payload) {
  return runInSession(async function (session) {
    var tradeQuery = Trade.findById(payload.tradeId);
    if (session) {
      tradeQuery.session(session);
    }
    var trade = await tradeQuery;

    if (!trade) {
      throw createHttpError(404, 'Trade not found.');
    }

    ensureTradePermission(trade, payload.actorUserId, payload.isAdmin);
    if (trade.status !== 'pending') {
      throw createHttpError(400, 'Only pending trades can be executed.');
    }

    var productQuery = Product.findById(trade.product);
    if (session) {
      productQuery.session(session);
    }
    var product = await productQuery;
    if (!product || !product.isActive) {
      throw createHttpError(404, 'Product not found or inactive.');
    }

    var quote = marketEngine.marketQuoteForProduct(product, new Date());
    var executionPrice = quote.marketPrice;
    var portfolio = await getOrCreatePortfolio(trade.user, session);

    var totalAmount = applyExecutedTradeToPortfolio(portfolio, product, trade.side, trade.quantity, executionPrice);
    await refreshPortfolioMetrics(portfolio, session);

    trade.executedPrice = executionPrice;
    trade.totalAmount = totalAmount;
    trade.status = 'executed';
    trade.executedAt = new Date();

    if (session) {
      await portfolio.save({ session: session });
      await trade.save({ session: session });
    } else {
      await portfolio.save();
      await trade.save();
    }

    return {
      trade: trade,
      portfolio: portfolio
    };
  });
}

async function executeInstantTrade(payload) {
  var pendingTrade = await createPendingTrade({
    userId: payload.userId,
    productId: payload.productId,
    side: payload.side,
    quantity: payload.quantity,
    requestedPrice: payload.requestedPrice,
    note: payload.note
  });

  return executePendingTrade({
    tradeId: pendingTrade.id,
    actorUserId: payload.userId,
    isAdmin: false
  });
}

async function cancelPendingTrade(payload) {
  var trade = await Trade.findById(payload.tradeId);
  if (!trade) {
    throw createHttpError(404, 'Trade not found.');
  }

  ensureTradePermission(trade, payload.actorUserId, payload.isAdmin);
  if (trade.status !== 'pending') {
    throw createHttpError(400, 'Only pending trades can be cancelled.');
  }

  trade.status = 'cancelled';
  trade.cancelledAt = new Date();
  if (payload.note !== undefined) {
    trade.note = String(payload.note || '').trim();
  }
  await trade.save();
  return trade;
}

async function deleteTrade(payload) {
  var trade = await Trade.findById(payload.tradeId);
  if (!trade) {
    throw createHttpError(404, 'Trade not found.');
  }

  ensureTradePermission(trade, payload.actorUserId, payload.isAdmin);
  if (trade.status === 'executed') {
    throw createHttpError(400, 'Executed trades cannot be deleted.');
  }

  await trade.deleteOne();
}

async function getPortfolioSnapshot(userId) {
  var portfolio = await getOrCreatePortfolio(userId, null);
  await refreshPortfolioMetrics(portfolio, null);
  await portfolio.save();
  return portfolio;
}

async function createPortfolio(payload) {
  return runInSession(async function (session) {
    var existing = await getPortfolioByUserId(payload.userId, session);
    if (existing) {
      throw createHttpError(409, 'Portfolio already exists for this user.');
    }

    var initialBalance = payload.initialBalance === undefined
      ? getDefaultVirtualBalance()
      : toRoundedMoney(payload.initialBalance);

    if (!Number.isFinite(initialBalance) || initialBalance < 0) {
      throw createHttpError(400, 'initialBalance must be a non-negative number.');
    }

    var portfolio = new Portfolio({
      user: payload.userId,
      virtualBalance: initialBalance
    });

    await refreshPortfolioMetrics(portfolio, session);
    if (session) {
      await portfolio.save({ session: session });
    } else {
      await portfolio.save();
    }

    return portfolio;
  });
}

async function adjustVirtualBalance(payload) {
  return runInSession(async function (session) {
    var portfolio = await getOrCreatePortfolio(payload.userId, session);
    var amount = toRoundedMoney(payload.amount);
    var direction = payload.direction;

    if (!Number.isFinite(amount) || amount <= 0) {
      throw createHttpError(400, 'Amount must be a positive number.');
    }

    if (direction === 'debit' && portfolio.virtualBalance < amount) {
      throw createHttpError(400, 'Insufficient virtual balance to debit this amount.');
    }

    if (direction === 'credit') {
      portfolio.virtualBalance = toRoundedMoney(portfolio.virtualBalance + amount);
    } else {
      portfolio.virtualBalance = toRoundedMoney(portfolio.virtualBalance - amount);
    }

    await refreshPortfolioMetrics(portfolio, session);
    if (session) {
      await portfolio.save({ session: session });
    } else {
      await portfolio.save();
    }

    return portfolio;
  });
}

async function deletePortfolio(payload) {
  var portfolio = await Portfolio.findOne({ user: payload.userId });
  if (!portfolio) {
    throw createHttpError(404, 'Portfolio not found.');
  }

  if (Array.isArray(portfolio.holdings) && portfolio.holdings.length > 0) {
    throw createHttpError(400, 'Cannot delete portfolio with active holdings.');
  }

  await portfolio.deleteOne();
}

module.exports = {
  createPortfolio: createPortfolio,
  createPendingTrade: createPendingTrade,
  updatePendingTrade: updatePendingTrade,
  executePendingTrade: executePendingTrade,
  executeInstantTrade: executeInstantTrade,
  cancelPendingTrade: cancelPendingTrade,
  deleteTrade: deleteTrade,
  getPortfolioSnapshot: getPortfolioSnapshot,
  adjustVirtualBalance: adjustVirtualBalance,
  deletePortfolio: deletePortfolio,
  createHttpError: createHttpError
};
