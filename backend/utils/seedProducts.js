var Product = require('../models/product');

var CATALOG_SECTIONS = [
  {
    code: 'ELEC',
    category: 'Electronics',
    items: [
      { name: 'Wireless Earbuds Pro', price: 79.99, inventory: 120, description: 'Bluetooth earbuds with deep bass and quick charging case.' },
      { name: '4K Streaming Stick', price: 49.99, inventory: 95, description: 'Plug-and-play media stick with voice remote and HDR support.' },
      { name: 'Smart Home Hub Mini', price: 89.0, inventory: 70, description: 'Compact home hub for lighting, scenes, and device automation.' },
      { name: 'Mechanical Keyboard RGB', price: 69.5, inventory: 85, description: 'Tactile keyboard with hotkeys, RGB lighting, and durable switches.' },
      { name: 'Portable Power Bank 20000mAh', price: 39.99, inventory: 140, description: 'High-capacity power bank with dual USB output and fast charging.' }
    ]
  },
  {
    code: 'FASH',
    category: 'Fashion',
    items: [
      { name: 'Classic Denim Jacket', price: 64.99, inventory: 80, description: 'Layer-ready denim jacket with relaxed fit and reinforced stitching.' },
      { name: 'Cotton Crew T-Shirt Pack', price: 29.99, inventory: 150, description: 'Soft breathable t-shirt pack designed for daily comfort.' },
      { name: 'Slim Fit Chino Pants', price: 44.5, inventory: 110, description: 'Stretch chino pants with clean silhouette and wrinkle resistance.' },
      { name: 'Everyday Running Sneakers', price: 74.99, inventory: 90, description: 'Lightweight cushioned sneakers for walking, gym, and casual wear.' },
      { name: 'Leather Bifold Wallet', price: 34.99, inventory: 130, description: 'Compact genuine leather wallet with multiple card slots.' }
    ]
  },
  {
    code: 'HOME',
    category: 'Home',
    items: [
      { name: 'Nonstick Cookware Set', price: 99.99, inventory: 65, description: 'Multi-piece cookware set with even heat base and easy-clean coating.' },
      { name: 'Memory Foam Pillow Pair', price: 42.0, inventory: 100, description: 'Ergonomic pillows that balance comfort and neck support.' },
      { name: 'LED Floor Lamp', price: 58.75, inventory: 75, description: 'Modern floor lamp with adjustable brightness and warm/cool modes.' },
      { name: 'Bamboo Laundry Basket', price: 33.5, inventory: 88, description: 'Foldable bamboo basket with breathable lining and carry handles.' },
      { name: 'Wall Art Frame Set', price: 27.99, inventory: 95, description: 'Coordinated wall frame set for living room, hallway, or office.' }
    ]
  },
  {
    code: 'BEAU',
    category: 'Beauty',
    items: [
      { name: 'Vitamin C Face Serum', price: 24.99, inventory: 140, description: 'Daily brightening serum with antioxidants and hydration support.' },
      { name: 'Hydrating Sheet Mask Pack', price: 18.5, inventory: 160, description: 'Moisture-rich mask set formulated for refreshed skin.' },
      { name: 'Herbal Shampoo 500ml', price: 14.99, inventory: 170, description: 'Gentle cleansing shampoo with botanical extracts and fresh scent.' },
      { name: 'Matte Lip Color Kit', price: 22.99, inventory: 125, description: 'Long-wear matte shades suitable for day-to-night looks.' },
      { name: 'Electric Facial Cleanser', price: 34.49, inventory: 85, description: 'Rechargeable facial brush with soft silicone bristles.' }
    ]
  },
  {
    code: 'SPRT',
    category: 'Sports',
    items: [
      { name: 'Adjustable Dumbbell Set', price: 129.99, inventory: 40, description: 'Space-saving dumbbell system with quick weight adjustment.' },
      { name: 'Yoga Mat Pro Grip', price: 31.99, inventory: 105, description: 'Non-slip yoga mat with comfort padding and carry strap.' },
      { name: 'Resistance Bands Bundle', price: 19.99, inventory: 180, description: 'Full body training band set with handles and anchor.' },
      { name: 'Compact Treadmill Pad', price: 299.0, inventory: 25, description: 'Under-desk treadmill for walking sessions at home or office.' },
      { name: 'Stainless Water Bottle', price: 17.49, inventory: 190, description: 'Insulated bottle that keeps drinks cold for extended hours.' }
    ]
  },
  {
    code: 'BOOK',
    category: 'Books',
    items: [
      { name: 'Productivity Mastery Guide', price: 16.99, inventory: 130, description: 'Practical methods to plan better and execute tasks faster.' },
      { name: 'Beginner JavaScript Handbook', price: 21.5, inventory: 120, description: 'Step-by-step programming guide for web development beginners.' },
      { name: 'Mindful Living Journal', price: 13.99, inventory: 140, description: 'Prompted journal for gratitude, focus, and daily reflection.' },
      { name: 'Modern Cooking Basics', price: 24.99, inventory: 90, description: 'Recipe-driven kitchen handbook for home chefs at any level.' },
      { name: 'Personal Finance Blueprint', price: 19.75, inventory: 115, description: 'Money management framework covering saving, debt, and investing.' }
    ]
  },
  {
    code: 'GROC',
    category: 'Grocery',
    items: [
      { name: 'Organic Arabica Coffee Beans', price: 15.99, inventory: 160, description: 'Medium roast whole beans with balanced aroma and flavor.' },
      { name: 'Premium Green Tea Bags', price: 9.99, inventory: 210, description: 'Smooth green tea bags packed for fresh daily brewing.' },
      { name: 'Raw Forest Honey 500g', price: 12.49, inventory: 170, description: 'Natural unfiltered honey with rich floral notes.' },
      { name: 'Protein Oats Mix 1kg', price: 14.75, inventory: 150, description: 'High-fiber oat mix ideal for breakfast and post-workout meals.' },
      { name: 'Mixed Nuts Snack Pack', price: 11.99, inventory: 200, description: 'Roasted nut blend for healthy snacking throughout the day.' }
    ]
  },
  {
    code: 'TOYS',
    category: 'Toys',
    items: [
      { name: 'STEM Building Blocks Set', price: 39.99, inventory: 90, description: 'Creative construction kit that promotes logic and motor skills.' },
      { name: 'Remote Control Drift Car', price: 54.99, inventory: 60, description: 'Fast RC car with stable handling and rechargeable battery.' },
      { name: 'Plush Animal Gift Bundle', price: 26.5, inventory: 110, description: 'Soft plush toy pack suitable for gifting and play.' },
      { name: 'Puzzle Challenge 1000 Pieces', price: 18.99, inventory: 125, description: 'Detailed 1000-piece puzzle for family and solo sessions.' },
      { name: 'Kids Art Craft Box', price: 23.99, inventory: 100, description: 'All-in-one craft set with papers, colors, and safe tools.' }
    ]
  },
  {
    code: 'AUTO',
    category: 'Automotive',
    items: [
      { name: 'Car Phone Mount', price: 16.99, inventory: 150, description: 'Dashboard or vent mount with 360-degree rotation support.' },
      { name: 'Portable Tire Inflator', price: 44.99, inventory: 80, description: 'Compact digital inflator for cars, bikes, and sports gear.' },
      { name: 'Seat Organizer Premium', price: 28.0, inventory: 95, description: 'Backseat organizer with multiple storage pockets and bottle holders.' },
      { name: 'Dash Cam Full HD', price: 89.99, inventory: 70, description: 'Wide-angle dash camera with loop recording and night mode.' },
      { name: 'Microfiber Cleaning Kit', price: 14.49, inventory: 140, description: 'Auto detailing kit with microfiber cloths and applicators.' }
    ]
  },
  {
    code: 'PETS',
    category: 'Pet Supplies',
    items: [
      { name: 'Orthopedic Dog Bed', price: 59.99, inventory: 75, description: 'Supportive foam bed designed for medium and large dogs.' },
      { name: 'Cat Scratching Post Tower', price: 49.5, inventory: 65, description: 'Stable cat tower with sisal post and lounging platform.' },
      { name: 'Pet Grooming Brush Set', price: 18.99, inventory: 145, description: 'Dual-brush kit to reduce shedding and maintain coat health.' },
      { name: 'Automatic Pet Feeder', price: 79.0, inventory: 55, description: 'Programmable feeder for portion control and scheduled meals.' },
      { name: 'Leash and Collar Combo', price: 21.99, inventory: 130, description: 'Comfort-fit collar and strong leash set for daily walks.' }
    ]
  }
];

function buildSampleProducts() {
  var products = [];
  var counter = 0;

  CATALOG_SECTIONS.forEach(function (section) {
    section.items.forEach(function (item) {
      counter += 1;
      var serial = String(counter).padStart(3, '0');
      var sku = 'SHP-' + section.code + '-' + serial;
      products.push({
        name: item.name,
        sku: sku,
        category: section.category,
        description: item.description,
        imageUrl: 'https://picsum.photos/seed/' + sku.toLowerCase() + '/900/900',
        price: item.price,
        inventory: item.inventory,
        isActive: true
      });
    });
  });

  return products;
}

var SAMPLE_PRODUCTS = buildSampleProducts();

async function ensureSeedProducts() {
  if (!SAMPLE_PRODUCTS.length) {
    return;
  }

  var operations = SAMPLE_PRODUCTS.map(function (product) {
    return {
      updateOne: {
        filter: { sku: product.sku },
        update: { $setOnInsert: product },
        upsert: true
      }
    };
  });

  var result = await Product.bulkWrite(operations, { ordered: false });
  var insertedCount = result && typeof result.upsertedCount === 'number'
    ? result.upsertedCount
    : 0;

  if (insertedCount > 0) {
    console.log('Seeded ' + insertedCount + ' Shopez sample products.');
  }
}

module.exports = {
  ensureSeedProducts: ensureSeedProducts
};
