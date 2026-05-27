const express = require('express');
const router = express.Router();
const Stock = require('../models/Stock');
const verifyToken = require('./auth').verifyToken;

// List stocks with pagination and filters
router.get('/', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      currency, 
      sector, 
      search,
      sortBy = 'ticker',
      sortOrder = 'asc'
    } = req.query;

    // Build filter object
    const filter = {};
    if (currency) filter.currency = currency;
    if (sector) filter['metadata.sector'] = new RegExp(sector, 'i');
    if (search) {
      filter.$or = [
        { ticker: new RegExp(search, 'i') },
        { name: new RegExp(search, 'i') }
      ];
    }

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [stocks, total] = await Promise.all([
      Stock.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit)),
      Stock.countDocuments(filter)
    ]);

    res.json({
      stocks,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Get stocks error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get specific stock by ticker
router.get('/:ticker', async (req, res) => {
  try {
    const stock = await Stock.findOne({ ticker: req.params.ticker.toUpperCase() });
    if (!stock) {
      return res.status(404).json({ message: 'Stock not found' });
    }
    res.json(stock);
  } catch (error) {
    console.error('Get stock error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get price history for a stock
router.get('/:ticker/history', async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const stock = await Stock.findOne({ ticker: req.params.ticker.toUpperCase() });
    if (!stock) {
      return res.status(404).json({ message: 'Stock not found' });
    }

    // Filter history by days
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - parseInt(days));

    const history = stock.priceHistory
      .filter(h => h.timestamp >= cutoffDate)
      .map(h => ({
        price: h.price,
        timestamp: h.timestamp,
        movingAvg: stock.movingAvg
      }));

    res.json({
      ticker: stock.ticker,
      history,
      currentPrice: stock.lastPrice,
      movingAvg: stock.movingAvg
    });
  } catch (error) {
    console.error('Get stock history error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Add stock (admin only - for demo purposes)
router.post('/', verifyToken, async (req, res) => {
  try {
    const stock = new Stock(req.body);
    const saved = await stock.save();
    res.status(201).json(saved);
  } catch (error) {
    console.error('Create stock error:', error);
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
