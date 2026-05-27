const express = require('express');
const router = express.Router();
const Watchlist = require('../models/Watchlist');
const Stock = require('../models/Stock');
const verifyToken = require('./auth').verifyToken;

// Get user's watchlist
router.get('/', verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    let watchlist = await Watchlist.findOne({ userId });
    
    if (!watchlist) {
      watchlist = new Watchlist({ userId, tickers: [] });
      await watchlist.save();
    }

    // Get stock details for each ticker
    const stocks = await Stock.find({ 
      ticker: { $in: watchlist.tickers } 
    });

    res.json({
      tickers: watchlist.tickers,
      stocks: stocks.map(stock => ({
        ticker: stock.ticker,
        name: stock.name,
        lastPrice: stock.lastPrice,
        currency: stock.currency,
        lastUpdated: stock.lastUpdated,
        metadata: stock.metadata
      }))
    });
  } catch (error) {
    console.error('Get watchlist error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Add ticker to watchlist
router.post('/add', verifyToken, async (req, res) => {
  try {
    const { ticker } = req.body;
    const userId = req.user.userId;

    if (!ticker) {
      return res.status(400).json({ message: 'Ticker is required' });
    }

    // Verify stock exists
    const stock = await Stock.findOne({ ticker: ticker.toUpperCase() });
    if (!stock) {
      return res.status(404).json({ message: 'Stock not found' });
    }

    let watchlist = await Watchlist.findOne({ userId });
    
    if (!watchlist) {
      watchlist = new Watchlist({ userId, tickers: [] });
    }

    // Check if already in watchlist
    if (watchlist.tickers.includes(ticker.toUpperCase())) {
      return res.status(400).json({ message: 'Stock already in watchlist' });
    }

    watchlist.tickers.push(ticker.toUpperCase());
    watchlist.updatedAt = new Date();
    await watchlist.save();

    res.json({
      message: 'Stock added to watchlist',
      ticker: ticker.toUpperCase()
    });
  } catch (error) {
    console.error('Add to watchlist error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Remove ticker from watchlist
router.delete('/remove/:ticker', verifyToken, async (req, res) => {
  try {
    const { ticker } = req.params;
    const userId = req.user.userId;

    const watchlist = await Watchlist.findOne({ userId });
    
    if (!watchlist) {
      return res.status(404).json({ message: 'Watchlist not found' });
    }

    const tickerIndex = watchlist.tickers.indexOf(ticker.toUpperCase());
    if (tickerIndex === -1) {
      return res.status(404).json({ message: 'Stock not in watchlist' });
    }

    watchlist.tickers.splice(tickerIndex, 1);
    watchlist.updatedAt = new Date();
    await watchlist.save();

    res.json({
      message: 'Stock removed from watchlist',
      ticker: ticker.toUpperCase()
    });
  } catch (error) {
    console.error('Remove from watchlist error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

module.exports = router;
