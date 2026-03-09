var mongoose = require('mongoose');

var tradeSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
    index: true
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
  side: {
    type: String,
    required: true,
    enum: ['buy', 'sell']
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  requestedPrice: {
    type: Number,
    required: true,
    min: 0
  },
  executedPrice: {
    type: Number,
    min: 0,
    default: null
  },
  totalAmount: {
    type: Number,
    min: 0,
    default: null
  },
  status: {
    type: String,
    required: true,
    enum: ['pending', 'executed', 'cancelled'],
    default: 'pending',
    index: true
  },
  note: {
    type: String,
    trim: true,
    default: ''
  },
  requestedAt: {
    type: Date,
    default: Date.now
  },
  executedAt: {
    type: Date,
    default: null
  },
  cancelledAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

tradeSchema.index({ user: 1, createdAt: -1 });
tradeSchema.index({ status: 1, createdAt: -1 });

tradeSchema.set('toJSON', {
  transform: function (doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('Trade', tradeSchema);
