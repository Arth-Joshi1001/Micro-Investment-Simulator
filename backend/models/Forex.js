const mongoose = require('mongoose');

const forexSchema = new mongoose.Schema({
  pair: { 
    type: String, 
    required: true, 
    unique: true,
    uppercase: true,
    match: [/^[A-Z]{6}$/, 'Pair must be 6 uppercase letters (e.g., USDINR)']
  },
  base: { 
    type: String, 
    required: true,
    uppercase: true,
    enum: ['USD', 'INR', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD']
  },
  target: { 
    type: String, 
    required: true,
    uppercase: true,
    enum: ['USD', 'INR', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD']
  },
  rate: { type: Number, required: true, min: 0 },
  timestamp: { type: Date, default: Date.now }
});

// Indexes for performance
forexSchema.index({ pair: 1 });
forexSchema.index({ timestamp: 1 });
forexSchema.index({ base: 1, target: 1 });

module.exports = mongoose.model('Forex', forexSchema);
