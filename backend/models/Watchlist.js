const mongoose = require('mongoose');

const watchlistSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true
  },
  tickers: [{ 
    type: String,
    uppercase: true,
    trim: true
  }],
  createdAt: { 
    type: Date, 
    default: Date.now 
  },
  updatedAt: { 
    type: Date, 
    default: Date.now 
  }
});

// Indexes for performance
watchlistSchema.index({ userId: 1 });
watchlistSchema.index({ updatedAt: 1 });

module.exports = mongoose.model('Watchlist', watchlistSchema);
