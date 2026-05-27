const express = require('express');
const router = express.Router();
const Portfolio = require('../models/Portfolio');
const Stock = require('../models/Stock');
const CurrencyService = require('../services/currencyService');
const verifyToken = require('./auth').verifyToken;

// Get portfolio with current values and P/L
router.get('/', verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const portfolio = await Portfolio.findOne({ userId });
    
    if (!portfolio) {
      return res.json({
        userId,
        holdings: [],
        totalValue: 0,
        totalCost: 0,
        totalPnL: 0,
        totalPnLPercent: 0,
        updatedAt: new Date()
      });
    }

    // Get current stock prices and calculate P/L
    const holdingsWithValues = await Promise.all(
      portfolio.holdings.map(async (holding) => {
        const stock = await Stock.findOne({ ticker: holding.ticker });
        if (!stock) {
          return {
            ...holding.toObject(),
            currentPrice: 0,
            currentValue: 0,
            costBasis: holding.quantity * holding.avgCost,
            pnl: 0,
            pnlPercent: 0
          };
        }

        // Convert to user's currency
        const user = await require('../models/User').findById(userId);
        const currentPrice = await CurrencyService.convert(
          stock.lastPrice, 
          stock.currency, 
          user.currency
        );
        
        const currentValue = holding.quantity * currentPrice;
        const costBasis = holding.quantity * holding.avgCost;
        const pnl = currentValue - costBasis;
        const pnlPercent = costBasis > 0 ? (pnl / costBasis) * 100 : 0;

        return {
          ...holding.toObject(),
          currentPrice,
          currentValue,
          costBasis,
          pnl,
          pnlPercent
        };
      })
    );

    // Calculate totals
    const totalValue = holdingsWithValues.reduce((sum, h) => sum + h.currentValue, 0);
    const totalCost = holdingsWithValues.reduce((sum, h) => sum + h.costBasis, 0);
    const totalPnL = totalValue - totalCost;
    const totalPnLPercent = totalCost > 0 ? (totalPnL / totalCost) * 100 : 0;

    res.json({
      userId,
      holdings: holdingsWithValues,
      totalValue,
      totalCost,
      totalPnL,
      totalPnLPercent,
      updatedAt: portfolio.updatedAt
    });
  } catch (error) {
    console.error('Get portfolio error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get portfolio by userId (for admin/demo purposes)
router.get('/:userId', async (req, res) => {
  try {
    const portfolio = await Portfolio.findOne({ userId: req.params.userId });
    res.json(portfolio || {});
  } catch (error) {
    console.error('Get portfolio by userId error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Create portfolio
router.post('/', verifyToken, async (req, res) => {
  try {
    const portfolio = new Portfolio({
      ...req.body,
      userId: req.user.userId
    });
    const saved = await portfolio.save();
    res.status(201).json(saved);
  } catch (error) {
    console.error('Create portfolio error:', error);
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
