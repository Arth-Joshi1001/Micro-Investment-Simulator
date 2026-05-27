const mongoose = require('mongoose');

const stockSchema = new mongoose.Schema({
  ticker: { 
    type: String, 
    required: true, 
    unique: true,
    uppercase: true,
    trim: true
  },
  name: { type: String, required: true, trim: true },
  lastPrice: { type: Number, required: true, min: 0 },
  currency: {
    type: String,
    default: 'USD',
    enum: ['USD', 'INR', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD']
  },
  lastUpdated: { type: Date, default: Date.now },
  movingAvg: { type: Number, default: 0 }, // 5-period simple moving average
  priceHistory: [{ price: Number, timestamp: Date }], // Last 20 prices for moving avg
  metadata: {
    sector: { type: String, trim: true },
    exchange: { type: String, trim: true },
    marketCap: { type: Number },
    volume: { type: Number, default: 0 }
  }
});

// Indexes for performance
stockSchema.index({ ticker: 1 });
stockSchema.index({ currency: 1 });
stockSchema.index({ lastUpdated: 1 });
stockSchema.index({ 'metadata.sector': 1 });

module.exports = mongoose.model('Stock', stockSchema);
