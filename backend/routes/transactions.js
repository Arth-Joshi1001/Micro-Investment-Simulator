const express = require('express');
const router = express.Router();
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const Stock = require('../models/Stock');
const Portfolio = require('../models/Portfolio');
const CurrencyService = require('../services/currencyService');
const verifyToken = require('./auth').verifyToken;

// Check spending limits for user
async function checkLimits(userId, amount) {
  const user = await User.findById(userId);
  if (!user) throw new Error('User not found');

  // Check daily limit
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const dailySpent = await Transaction.aggregate([
    {
      $match: {
        userId: userId,
        type: 'BUY',
        createdAt: { $gte: today, $lt: tomorrow }
      }
    },
    {
      $group: {
        _id: null,
        total: { $sum: '$convertedAmountLocal' }
      }
    }
  ]);

  const dailyTotal = dailySpent.length > 0 ? dailySpent[0].total : 0;
  if (dailyTotal + amount > user.dailyLimit) {
    throw new Error(`Daily limit exceeded. You can spend ${user.dailyLimit - dailyTotal} more today.`);
  }

  // Check weekly limit
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);

  const weeklySpent = await Transaction.aggregate([
    {
      $match: {
        userId: userId,
        type: 'BUY',
        createdAt: { $gte: weekAgo }
      }
    },
    {
      $group: {
        _id: null,
        total: { $sum: '$convertedAmountLocal' }
      }
    }
  ]);

  const weeklyTotal = weeklySpent.length > 0 ? weeklySpent[0].total : 0;
  if (weeklyTotal + amount > user.weeklyLimit) {
    throw new Error(`Weekly limit exceeded. You can spend ${user.weeklyLimit - weeklyTotal} more this week.`);
  }
}

// Buy stock
router.post('/buy', verifyToken, async (req, res) => {
  try {
    const { ticker, quantity } = req.body;
    const userId = req.user.userId;

    // Validation
    if (!ticker || !quantity || quantity <= 0) {
      return res.status(400).json({ message: 'Ticker and valid quantity are required' });
    }

    // Get stock
    const stock = await Stock.findOne({ ticker: ticker.toUpperCase() });
    if (!stock) {
      return res.status(404).json({ message: 'Stock not found' });
    }

    // Get user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Calculate amounts
    const totalAmount = stock.lastPrice * quantity;
    const forexRate = await CurrencyService.getRate(stock.currency, user.currency);
    const convertedAmount = await CurrencyService.convert(totalAmount, stock.currency, user.currency);

    // Check virtual balance
    if (user.virtualBalance < convertedAmount) {
      return res.status(400).json({ message: 'Insufficient virtual balance' });
    }

    // Check limits
    await checkLimits(userId, convertedAmount);

    // Create transaction
    const transaction = new Transaction({
      userId,
      ticker: stock.ticker,
      type: 'BUY',
      quantity,
      pricePerUnit: stock.lastPrice,
      currency: stock.currency,
      convertedAmountLocal: convertedAmount,
      forexRate
    });

    await transaction.save();

    // Update portfolio
    await updatePortfolio(userId, stock.ticker, quantity, stock.lastPrice, stock.currency, 'BUY');

    // Deduct from virtual balance
    user.virtualBalance -= convertedAmount;
    await user.save();

    // Update portfolio cash balance
    const portfolio = await Portfolio.findOne({ userId });
    if (portfolio) {
      portfolio.cashBalance -= convertedAmount;
      await portfolio.save();
    }

    res.status(201).json({
      message: 'Buy order executed successfully',
      transaction: {
        id: transaction._id,
        ticker: transaction.ticker,
        type: transaction.type,
        quantity: transaction.quantity,
        pricePerUnit: transaction.pricePerUnit,
        totalAmount: totalAmount,
        convertedAmount: convertedAmount,
        currency: user.currency,
        createdAt: transaction.createdAt
      }
    });
  } catch (error) {
    console.error('Buy transaction error:', error);
    res.status(400).json({ message: error.message });
  }
});

// Sell stock
router.post('/sell', verifyToken, async (req, res) => {
  try {
    const { ticker, quantity } = req.body;
    const userId = req.user.userId;

    // Validation
    if (!ticker || !quantity || quantity <= 0) {
      return res.status(400).json({ message: 'Ticker and valid quantity are required' });
    }

    // Get stock
    const stock = await Stock.findOne({ ticker: ticker.toUpperCase() });
    if (!stock) {
      return res.status(404).json({ message: 'Stock not found' });
    }

    // Get user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Get portfolio
    const portfolio = await Portfolio.findOne({ userId });

    // Check if user has enough shares
    const holding = portfolio?.holdings.find(h => h.ticker === stock.ticker);
    
    if (!holding || holding.quantity < quantity) {
      return res.status(400).json({ message: 'Insufficient shares to sell' });
    }

    // Calculate amounts
    const totalAmount = stock.lastPrice * quantity;
    const forexRate = await CurrencyService.getRate(stock.currency, user.currency);
    const convertedAmount = await CurrencyService.convert(totalAmount, stock.currency, user.currency);

    // Create transaction
    const transaction = new Transaction({
      userId,
      ticker: stock.ticker,
      type: 'SELL',
      quantity,
      pricePerUnit: stock.lastPrice,
      currency: stock.currency,
      convertedAmountLocal: convertedAmount,
      forexRate
    });

    await transaction.save();

    // Update portfolio
    await updatePortfolio(userId, stock.ticker, quantity, stock.lastPrice, stock.currency, 'SELL');

    // Add to virtual balance
    user.virtualBalance += convertedAmount;
    await user.save();

    // Update portfolio cash balance
    if (portfolio) {
      portfolio.cashBalance += convertedAmount;
      await portfolio.save();
    }

    res.status(201).json({
      message: 'Sell order executed successfully',
      transaction: {
        id: transaction._id,
        ticker: transaction.ticker,
        type: transaction.type,
        quantity: transaction.quantity,
        pricePerUnit: transaction.pricePerUnit,
        totalAmount: totalAmount,
        convertedAmount: convertedAmount,
        currency: user.currency,
        createdAt: transaction.createdAt
      }
    });
  } catch (error) {
    console.error('Sell transaction error:', error);
    res.status(400).json({ message: error.message });
  }
});

// Update portfolio holdings
async function updatePortfolio(userId, ticker, quantity, price, currency, type) {
  const portfolio = await Portfolio.findOne({ userId });
  
  if (!portfolio) {
    // Create new portfolio
    const newPortfolio = new Portfolio({
      userId,
      holdings: [{
        ticker,
        quantity: type === 'BUY' ? quantity : -quantity,
        avgCost: price,
        currency,
        lastUpdated: new Date()
      }]
    });
    await newPortfolio.save();
    return;
  }

  const holdingIndex = portfolio.holdings.findIndex(h => h.ticker === ticker);
  
  if (holdingIndex === -1) {
    // Add new holding
    portfolio.holdings.push({
      ticker,
      quantity: type === 'BUY' ? quantity : -quantity,
      avgCost: price,
      currency,
      lastUpdated: new Date()
    });
  } else {
    // Update existing holding
    const holding = portfolio.holdings[holdingIndex];
    const newQuantity = type === 'BUY' 
      ? holding.quantity + quantity 
      : holding.quantity - quantity;
    
    if (newQuantity <= 0) {
      // Remove holding if quantity is 0 or negative
      portfolio.holdings.splice(holdingIndex, 1);
    } else {
      // Update quantity and average cost
      const totalCost = (holding.quantity * holding.avgCost) + (quantity * price);
      holding.quantity = newQuantity;
      holding.avgCost = totalCost / newQuantity;
      holding.lastUpdated = new Date();
    }
  }

  portfolio.updatedAt = new Date();
  await portfolio.save();
}

// Get user transactions
router.get('/', verifyToken, async (req, res) => {
  try {
    const { page = 1, limit = 20, type, ticker } = req.query;
    const userId = req.user.userId;

    const filter = { userId };
    if (type) filter.type = type.toUpperCase();
    if (ticker) filter.ticker = ticker.toUpperCase();

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Transaction.countDocuments(filter)
    ]);

    res.json({
      transactions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

module.exports = router;
