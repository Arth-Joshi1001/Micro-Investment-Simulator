const express = require('express');
const router = express.Router();
const Transaction = require('../models/Transaction');
const Portfolio = require('../models/Portfolio');
const Stock = require('../models/Stock');
const CurrencyService = require('../services/currencyService');
const verifyToken = require('./auth').verifyToken;

// Get portfolio summary with analytics
router.get('/portfolio-summary', verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const user = await require('../models/User').findById(userId);
    
    // Get portfolio
    const portfolio = await Portfolio.findOne({ userId });
    if (!portfolio) {
      return res.json({
        totalValue: 0,
        totalCost: 0,
        totalPnL: 0,
        totalPnLPercent: 0,
        holdings: [],
        assetAllocation: [],
        dailyPnL: 0,
        weeklyPnL: 0
      });
    }

    // Calculate current values and P/L for each holding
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

    // Calculate asset allocation
    const assetAllocation = holdingsWithValues.map(holding => ({
      ticker: holding.ticker,
      value: holding.currentValue,
      percentage: totalValue > 0 ? (holding.currentValue / totalValue) * 100 : 0
    })).sort((a, b) => b.value - a.value);

    // Calculate daily P/L
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const dailyTransactions = await Transaction.find({
      userId,
      createdAt: { $gte: today, $lt: tomorrow }
    });

    const dailyPnL = dailyTransactions.reduce((sum, t) => {
      return sum + (t.type === 'BUY' ? -t.convertedAmountLocal : t.convertedAmountLocal);
    }, 0);

    // Calculate weekly P/L
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    const weeklyTransactions = await Transaction.find({
      userId,
      createdAt: { $gte: weekAgo }
    });

    const weeklyPnL = weeklyTransactions.reduce((sum, t) => {
      return sum + (t.type === 'BUY' ? -t.convertedAmountLocal : t.convertedAmountLocal);
    }, 0);

    res.json({
      totalValue,
      totalCost,
      totalPnL,
      totalPnLPercent,
      holdings: holdingsWithValues,
      assetAllocation,
      dailyPnL,
      weeklyPnL,
      currency: user.currency,
      updatedAt: portfolio.updatedAt
    });
  } catch (error) {
    console.error('Get portfolio summary error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get transaction history with charts data
router.get('/transaction-history', verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { days = 30 } = req.query;
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const transactions = await Transaction.find({
      userId,
      createdAt: { $gte: startDate }
    }).sort({ createdAt: 1 });

    // Group by date for chart data
    const dailyData = {};
    transactions.forEach(transaction => {
      const date = transaction.createdAt.toISOString().split('T')[0];
      if (!dailyData[date]) {
        dailyData[date] = { date, buy: 0, sell: 0, net: 0 };
      }
      
      if (transaction.type === 'BUY') {
        dailyData[date].buy += transaction.convertedAmountLocal;
      } else {
        dailyData[date].sell += transaction.convertedAmountLocal;
      }
      
      dailyData[date].net = dailyData[date].sell - dailyData[date].buy;
    });

    const chartData = Object.values(dailyData);

    res.json({
      transactions: transactions.map(t => ({
        id: t._id,
        ticker: t.ticker,
        type: t.type,
        quantity: t.quantity,
        pricePerUnit: t.pricePerUnit,
        amount: t.convertedAmountLocal,
        currency: t.currency,
        createdAt: t.createdAt
      })),
      chartData,
      summary: {
        totalTransactions: transactions.length,
        totalBuy: transactions.filter(t => t.type === 'BUY').length,
        totalSell: transactions.filter(t => t.type === 'SELL').length,
        totalBuyAmount: transactions
          .filter(t => t.type === 'BUY')
          .reduce((sum, t) => sum + t.convertedAmountLocal, 0),
        totalSellAmount: transactions
          .filter(t => t.type === 'SELL')
          .reduce((sum, t) => sum + t.convertedAmountLocal, 0)
      }
    });
  } catch (error) {
    console.error('Get transaction history error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get top performing stocks
router.get('/top-performers', verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const portfolio = await Portfolio.findOne({ userId });
    
    if (!portfolio) {
      return res.json([]);
    }

    const holdingsWithValues = await Promise.all(
      portfolio.holdings.map(async (holding) => {
        const stock = await Stock.findOne({ ticker: holding.ticker });
        if (!stock) return null;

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
          ticker: holding.ticker,
          name: stock.name,
          quantity: holding.quantity,
          currentPrice,
          costBasis,
          currentValue,
          pnl,
          pnlPercent
        };
      })
    );

    const validHoldings = holdingsWithValues.filter(h => h !== null);
    const topPerformers = validHoldings
      .sort((a, b) => b.pnlPercent - a.pnlPercent)
      .slice(0, 10);

    res.json(topPerformers);
  } catch (error) {
    console.error('Get top performers error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get portfolio trends with aggregation
router.get('/portfolio-trends', verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { period = 'monthly' } = req.query;

    let groupBy;
    if (period === 'daily') {
      groupBy = {
        $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
      };
    } else if (period === 'weekly') {
      groupBy = {
        $dateToString: { format: '%Y-%U', date: '$createdAt' }
      };
    } else { // monthly
      groupBy = {
        $dateToString: { format: '%Y-%m', date: '$createdAt' }
      };
    }

    const trends = await require('../models/Transaction').aggregate([
      { $match: { userId: require('mongoose').Types.ObjectId(userId) } },
      {
        $group: {
          _id: groupBy,
          totalBuy: {
            $sum: { $cond: [{ $eq: ['$type', 'BUY'] }, '$convertedAmountLocal', 0] }
          },
          totalSell: {
            $sum: { $cond: [{ $eq: ['$type', 'SELL'] }, '$convertedAmountLocal', 0] }
          },
          netPnL: {
            $sum: { $cond: [{ $eq: ['$type', 'BUY'] }, { $multiply: ['$convertedAmountLocal', -1] }, '$convertedAmountLocal'] }
          },
          transactionCount: { $sum: 1 }
        }
      },
      { $sort: { '_id': 1 } }
    ]);

    res.json({
      period,
      trends: trends.map(t => ({
        period: t._id,
        totalBuy: t.totalBuy,
        totalSell: t.totalSell,
        netPnL: t.netPnL,
        transactionCount: t.transactionCount
      }))
    });
  } catch (error) {
    console.error('Get portfolio trends error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get AI-style portfolio suggestions (rebalance / risk warnings)
router.get('/suggestions', verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const user = await require('../models/User').findById(userId);

    const portfolio = await Portfolio.findOne({ userId });
    if (!portfolio || !portfolio.holdings || portfolio.holdings.length === 0) {
      return res.json({
        suggestions: [
          'You do not have any holdings yet. Start by adding a few diversified positions across different sectors and regions.'
        ],
        risks: [],
        summary: 'No holdings found. Build a diversified starter portfolio to begin investing.'
      });
    }

    const holdingsWithValues = await Promise.all(
      portfolio.holdings.map(async (holding) => {
        const stock = await Stock.findOne({ ticker: holding.ticker });
        if (!stock) {
          return null;
        }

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
          ticker: holding.ticker,
          quantity: holding.quantity,
          currentValue,
          costBasis,
          pnl,
          pnlPercent,
          sector: stock.metadata?.sector || 'Unknown',
          currency: stock.currency,
          exchange: stock.metadata?.exchange || 'Unknown'
        };
      })
    );

    const validHoldings = holdingsWithValues.filter(h => h !== null);
    const totalValue = validHoldings.reduce((sum, h) => sum + h.currentValue, 0);

    if (totalValue <= 0) {
      return res.json({
        suggestions: [
          'Your current portfolio value is very low. Consider increasing your invested amount gradually and diversifying across multiple stocks.'
        ],
        risks: [],
        summary: 'Portfolio value is very small; risk is limited but so is diversification.'
      });
    }

    // Compute allocation by ticker
    const byTicker = validHoldings.map(h => ({
      ticker: h.ticker,
      value: h.currentValue,
      percentage: (h.currentValue / totalValue) * 100,
      sector: h.sector,
      currency: h.currency
    })).sort((a, b) => b.percentage - a.percentage);

    // Compute allocation by sector
    const sectorMap = {};
    byTicker.forEach(h => {
      const key = h.sector || 'Unknown';
      if (!sectorMap[key]) {
        sectorMap[key] = 0;
      }
      sectorMap[key] += h.percentage;
    });

    const bySector = Object.entries(sectorMap)
      .map(([sector, percentage]) => ({ sector, percentage }))
      .sort((a, b) => b.percentage - a.percentage);

    // Compute allocation by region/currency
    const currencyMap = {};
    byTicker.forEach(h => {
      const key = h.currency || 'USD';
      if (!currencyMap[key]) {
        currencyMap[key] = 0;
      }
      currencyMap[key] += h.percentage;
    });

    const byCurrency = Object.entries(currencyMap)
      .map(([currency, percentage]) => ({ currency, percentage }))
      .sort((a, b) => b.percentage - a.percentage);

    const suggestions = [];
    const risks = [];

    // Concentration risk: single stock > 30% of portfolio
    const topHolding = byTicker[0];
    if (topHolding && topHolding.percentage > 30) {
      risks.push(
        `High concentration in ${topHolding.ticker} (~${topHolding.percentage.toFixed(1)}% of your portfolio).`
      );
      suggestions.push(
        `Consider gradually reducing exposure to ${topHolding.ticker} and redistributing into other stocks to avoid single-stock risk.`
      );
    }

    // Sector concentration risk: top sector > 40%
    const topSector = bySector[0];
    if (topSector && topSector.percentage > 40) {
      risks.push(
        `Your portfolio is heavily tilted towards the ${topSector.sector} sector (~${topSector.percentage.toFixed(1)}%).`
      );
      suggestions.push(
        `Add positions in other sectors (for example, combine Technology, Financials, Consumer, and Healthcare) to smooth sector-specific shocks.`
      );
    }

    // Region / currency skew: any currency > 70%
    const topCurrency = byCurrency[0];
    if (topCurrency && topCurrency.percentage > 70) {
      risks.push(
        `Most of your portfolio is in ${topCurrency.currency} assets (~${topCurrency.percentage.toFixed(1)}%), which increases currency/region risk.`
      );
      suggestions.push(
        `Consider adding more exposure in other markets/currencies so that no single region dominates your portfolio.`
      );
    }

    // If P&L is very concentrated in a few names
    const pnlSorted = validHoldings
      .slice()
      .sort((a, b) => Math.abs(b.pnl) - Math.abs(a.pnl));

    const topPnl = pnlSorted.slice(0, 3);
    if (topPnl.length > 0) {
      const contributors = topPnl
        .map(h => `${h.ticker} (${h.pnlPercent >= 0 ? '+' : ''}${h.pnlPercent.toFixed(1)}%)`)
        .join(', ');

      suggestions.push(
        `Your recent performance is driven mainly by: ${contributors}. Make sure you are comfortable with their risk and not overexposed.`
      );
    }

    // Fallback suggestion if nothing else triggered
    if (suggestions.length === 0 && risks.length === 0) {
      suggestions.push(
        'Your portfolio looks reasonably diversified across holdings, sectors, and regions. You can still refine it by aligning weights with your risk tolerance and time horizon.'
      );
    }

    const summaryParts = [];
    if (topHolding) {
      summaryParts.push(`Largest holding: ${topHolding.ticker} (~${topHolding.percentage.toFixed(1)}%).`);
    }
    if (topSector) {
      summaryParts.push(`Top sector: ${topSector.sector} (~${topSector.percentage.toFixed(1)}%).`);
    }
    if (topCurrency) {
      summaryParts.push(`Main region/currency: ${topCurrency.currency} (~${topCurrency.percentage.toFixed(1)}%).`);
    }

    res.json({
      suggestions,
      risks,
      summary: summaryParts.join(' '),
      allocation: {
        byTicker,
        bySector,
        byCurrency
      }
    });
  } catch (error) {
    console.error('Get portfolio suggestions error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

module.exports = router;
