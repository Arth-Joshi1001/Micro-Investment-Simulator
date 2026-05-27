const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true
  },
  ticker: { 
    type: String, 
    required: true,
    uppercase: true,
    trim: true,
    index: true
  },
  type: { 
    type: String, 
    enum: ['BUY', 'SELL'], 
    required: true 
  },
  quantity: { 
    type: Number, 
    required: true, 
    min: 0.001 // Support fractional shares
  },
  pricePerUnit: { 
    type: Number, 
    required: true, 
    min: 0 
  },
  currency: { 
    type: String, 
    required: true,
    enum: ['USD', 'INR', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD']
  },
  convertedAmountLocal: { 
    type: Number, 
    required: true,
    min: 0
  },
  forexRate: { 
    type: Number, 
    required: true,
    min: 0
  },
  createdAt: { 
    type: Date, 
    default: Date.now,
    index: true
  }
});

// Compound indexes for performance
transactionSchema.index({ userId: 1, createdAt: -1 });
transactionSchema.index({ userId: 1, ticker: 1 });
transactionSchema.index({ userId: 1, type: 1, createdAt: -1 });

module.exports = mongoose.model('Transaction', transactionSchema);
