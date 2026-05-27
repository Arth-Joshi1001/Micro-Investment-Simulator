const mongoose = require('mongoose');

const portfolioSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    unique: true,
    index: true
  },
  holdings: [{
    ticker: {
      type: String,
      required: true,
      uppercase: true,
      trim: true
    },
    quantity: {
      type: Number,
      default: 0,
      min: 0
    },
    avgCost: {
      type: Number,
      default: 0,
      min: 0
    },
    currency: {
      type: String,
      required: true,
      enum: ['USD', 'INR', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD']
    },
    lastUpdated: {
      type: Date,
      default: Date.now
    }
  }],
  cashBalance: { type: Number, default: 10000, min: 0 }, // Virtual cash for simulation
  watchlist: [{ 
    type: String,
    uppercase: true,
    trim: true
  }],
  updatedAt: { 
    type: Date, 
    default: Date.now,
    index: true
  }
});

// Indexes for performance
portfolioSchema.index({ userId: 1 });
portfolioSchema.index({ updatedAt: 1 });

module.exports = mongoose.model('Portfolio', portfolioSchema);
