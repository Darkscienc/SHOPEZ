function toSeed(value) {
  var input = String(value || '');
  var hash = 0;
  var i;

  for (i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) % 1000003;
  }

  return hash;
}

export function buildProductMeta(product) {
  var seed = toSeed(product?.id || product?.sku || product?.name);
  var price = Number(product?.price || 0);
  var discountPercent = 10 + (seed % 31);
  var mrp = Number((price * (1 + discountPercent / 100)).toFixed(2));
  var ratingValue = Number((3.9 + ((seed % 11) / 10)).toFixed(1));
  var rating = ratingValue > 4.9 ? 4.9 : ratingValue;
  var reviews = 120 + (seed % 4900);
  var fullStars = Math.max(1, Math.min(5, Math.round(rating)));
  var stars = ''.padStart(fullStars, '★').padEnd(5, '☆');
  var delivery = seed % 3 === 0 ? 'Free Delivery' : 'Fast Delivery';

  return {
    discountPercent: discountPercent,
    mrp: mrp,
    rating: rating.toFixed(1),
    reviews: reviews,
    stars: stars,
    delivery: delivery
  };
}
