const express = require('express');
const router = express.Router();
const Forex = require('../models/Forex');
const CurrencyService = require('../services/currencyService');

// Get all forex rates
router.get('/', async (req, res) => {
  try {
    const rates = await Forex.find().sort({ timestamp: -1 });
    res.json(rates);
  } catch (error) {
    console.error('Get forex rates error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get specific forex rate
router.get('/:pair', async (req, res) => {
  try {
    const { pair } = req.params;
    const rate = await Forex.findOne({ 
      pair: pair.toUpperCase() 
    }).sort({ timestamp: -1 });
    
    if (!rate) {
      return res.status(404).json({ message: 'Exchange rate not found' });
    }
    
    res.json(rate);
  } catch (error) {
    console.error('Get forex rate error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Convert currency
router.post('/convert', async (req, res) => {
  try {
    const { amount, from, to } = req.body;
    
    if (!amount || !from || !to) {
      return res.status(400).json({ 
        message: 'Amount, from currency, and to currency are required' 
      });
    }

    if (amount <= 0) {
      return res.status(400).json({ 
        message: 'Amount must be positive' 
      });
    }

    const convertedAmount = await CurrencyService.convert(amount, from, to);
    const rate = await CurrencyService.getRate(from, to);

    res.json({
      originalAmount: amount,
      fromCurrency: from,
      toCurrency: to,
      convertedAmount,
      exchangeRate: rate,
      timestamp: new Date()
    });
  } catch (error) {
    console.error('Currency conversion error:', error);
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
