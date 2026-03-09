function roundMoney(value) {
  return Number(Number(value).toFixed(2));
}

function deterministicHash(input) {
  var hash = 0;
  var source = String(input || '');

  for (var i = 0; i < source.length; i += 1) {
    hash = ((hash << 5) - hash) + source.charCodeAt(i);
    hash |= 0;
  }

  return Math.abs(hash);
}

function computeFactor(seed, timestampSeconds) {
  var slowWave = Math.sin((timestampSeconds / 47) + (seed % 97));
  var fastWave = Math.cos((timestampSeconds / 19) + (seed % 43));
  return (slowWave * 0.018) + (fastWave * 0.01);
}

function marketQuoteForProduct(product, now) {
  var currentTime = now instanceof Date ? now : new Date();
  var timestampSeconds = Math.floor(currentTime.getTime() / 1000);
  var seed = deterministicHash(product.sku || product.id || product.name);
  var basePrice = Number(product.price || 0);

  var factorNow = computeFactor(seed, timestampSeconds);
  var factorPrev = computeFactor(seed, timestampSeconds - 60);

  var marketPrice = roundMoney(basePrice * (1 + factorNow));
  var previousPrice = roundMoney(basePrice * (1 + factorPrev));
  var change = roundMoney(marketPrice - previousPrice);
  var changePercent = previousPrice > 0
    ? roundMoney((change / previousPrice) * 100)
    : 0;

  var open = roundMoney(basePrice * (1 + computeFactor(seed, timestampSeconds - 3600)));
  var high = roundMoney(Math.max(open, marketPrice, previousPrice) * 1.003);
  var low = roundMoney(Math.min(open, marketPrice, previousPrice) * 0.997);
  var volumeBase = 500 + (seed % 9000);
  var volume = Math.round(volumeBase * (1 + Math.abs(changePercent) / 6));

  return {
    productId: product.id || String(product._id),
    sku: product.sku,
    name: product.name,
    category: product.category || 'General',
    imageUrl: product.imageUrl || '',
    basePrice: roundMoney(basePrice),
    marketPrice: marketPrice,
    currency: 'USD',
    dailyStats: {
      open: open,
      high: high,
      low: low,
      previousClose: previousPrice,
      change: change,
      changePercent: changePercent,
      volume: volume,
      asOf: currentTime.toISOString()
    }
  };
}

module.exports = {
  roundMoney: roundMoney,
  marketQuoteForProduct: marketQuoteForProduct
};
