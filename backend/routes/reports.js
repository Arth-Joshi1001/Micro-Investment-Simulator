const express = require('express');
const router = express.Router();
const Transaction = require('../models/Transaction');
const Portfolio = require('../models/Portfolio');
const Stock = require('../models/Stock');
const CurrencyService = require('../services/currencyService');
const verifyToken = require('./auth').verifyToken;

// Generate portfolio report
router.get('/portfolio', verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const user = await require('../models/User').findById(userId);

    // Get portfolio summary
    const portfolio = await Portfolio.findOne({ userId });
    const analytics = await require('./analytics').getPortfolioSummary(userId);

    // Get recent transactions
    const recentTransactions = await Transaction.find({ userId })
      .sort({ createdAt: -1 })
      .limit(20);

    // Generate report data
    const report = {
      generatedAt: new Date(),
      user: {
        name: user.name,
        email: user.email,
        currency: user.currency
      },
      portfolio: {
        totalValue: analytics.totalValue,
        totalCost: analytics.totalCost,
        totalPnL: analytics.totalPnL,
        totalPnLPercent: analytics.totalPnLPercent,
        dailyPnL: analytics.dailyPnL,
        weeklyPnL: analytics.weeklyPnL,
        holdingsCount: portfolio?.holdings?.length || 0
      },
      holdings: analytics.holdings,
      assetAllocation: analytics.assetAllocation,
      recentTransactions: recentTransactions.map(t => ({
        date: t.createdAt,
        ticker: t.ticker,
        type: t.type,
        quantity: t.quantity,
        pricePerUnit: t.pricePerUnit,
        amount: t.convertedAmountLocal
      })),
      summary: {
        totalTransactions: recentTransactions.length,
        period: 'Last 20 transactions'
      }
    };

    res.json(report);
  } catch (error) {
    console.error('Generate portfolio report error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Generate transaction report
router.get('/transactions', verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { startDate, endDate } = req.query;

    const filter = { userId };
    if (startDate && endDate) {
      filter.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const transactions = await Transaction.find(filter).sort({ createdAt: -1 });

    // Aggregate by type
    const buyTransactions = transactions.filter(t => t.type === 'BUY');
    const sellTransactions = transactions.filter(t => t.type === 'SELL');

    const report = {
      generatedAt: new Date(),
      period: {
        startDate: startDate || 'All time',
        endDate: endDate || 'All time'
      },
      summary: {
        totalTransactions: transactions.length,
        buyTransactions: buyTransactions.length,
        sellTransactions: sellTransactions.length,
        totalBuyAmount: buyTransactions.reduce((sum, t) => sum + t.convertedAmountLocal, 0),
        totalSellAmount: sellTransactions.reduce((sum, t) => sum + t.convertedAmountLocal, 0),
        netAmount: sellTransactions.reduce((sum, t) => sum + t.convertedAmountLocal, 0) -
                  buyTransactions.reduce((sum, t) => sum + t.convertedAmountLocal, 0)
      },
      transactions: transactions.map(t => ({
        id: t._id,
        date: t.createdAt,
        ticker: t.ticker,
        type: t.type,
        quantity: t.quantity,
        pricePerUnit: t.pricePerUnit,
        amount: t.convertedAmountLocal,
        currency: t.currency
      }))
    };

    res.json(report);
  } catch (error) {
    console.error('Generate transaction report error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

module.exports = router;
