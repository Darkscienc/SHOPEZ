var mongoose = require('mongoose');

var holdingSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  sku: {
    type: String,
    required: true,
    trim: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },
  avgBuyPrice: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },
  lastPrice: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },
  marketPrice: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },
  marketValue: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },
  unrealizedPnl: {
    type: Number,
    required: true,
    default: 0
  }
}, { _id: false });

var portfolioSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true
  },
  virtualBalance: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },
  holdings: {
    type: [holdingSchema],
    default: []
  },
  totalHoldingsValue: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },
  totalUnrealizedPnl: {
    type: Number,
    required: true,
    default: 0
  },
  netWorth: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },
  lastUpdatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

portfolioSchema.set('toJSON', {
  transform: function (doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('Portfolio', portfolioSchema);
