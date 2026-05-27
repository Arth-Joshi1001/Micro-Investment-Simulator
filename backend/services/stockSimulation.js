const Stock = require('../models/Stock');
const CurrencyService = require('./currencyService');
const https = require('https');

class StockSimulation {
  constructor() {
    this.isRunning = false;
    this.intervalId = null;
    this.updateInterval = 5000; // 5 seconds
  }

  /**
   * Start the stock price simulation
   */
  start() {
    if (this.isRunning) return;
    
    this.isRunning = true;
    console.log('Starting stock price simulation...');
    
    this.intervalId = setInterval(async () => {
      await this.updateStockPrices();
    }, this.updateInterval);
  }

  /**
   * Stop the stock price simulation
   */
  stop() {
    if (!this.isRunning) return;
    
    this.isRunning = false;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    console.log('Stock price simulation stopped.');
  }

  /**
   * Update all stock prices with random walk
   */
  async updateStockPrices() {
    try {
      const stocks = await Stock.find({});
      const apiKey = process.env.FINNHUB_API_KEY;

      for (const stock of stocks) {
        let newPrice;

        if (apiKey) {
          // Try to fetch real-time price from Finnhub for all stocks
          const realPrice = await this.fetchRealPriceFromFinnhub(stock.ticker, apiKey);
          if (realPrice && realPrice > 0) {
            newPrice = realPrice;
          } else {
            newPrice = this.calculateNewPrice(stock.lastPrice);
          }
        } else {
          // Fallback to simulation when API key is missing
          newPrice = this.calculateNewPrice(stock.lastPrice);
        }
        stock.lastPrice = newPrice;
        stock.lastUpdated = new Date();

        // Update price history (keep last 20)
        stock.priceHistory.push({ price: newPrice, timestamp: new Date() });
        if (stock.priceHistory.length > 20) {
          stock.priceHistory.shift();
        }

        // Calculate moving average (5-period)
        if (stock.priceHistory.length >= 5) {
          const recentPrices = stock.priceHistory.slice(-5).map(h => h.price);
          stock.movingAvg = recentPrices.reduce((sum, price) => sum + price, 0) / 5;
        }

        await stock.save();
      }

      console.log(`Updated ${stocks.length} stock prices`);
    } catch (error) {
      console.error('Error updating stock prices:', error);
    }
  }

  /**
   * Calculate new price using random walk
   * @param {number} currentPrice - Current stock price
   * @returns {number} New price
   */
  calculateNewPrice(currentPrice) {
    // Random walk: ±0.5% change per update
    const changePercent = (Math.random() - 0.5) * 0.01; // -0.5% to +0.5%
    const newPrice = currentPrice * (1 + changePercent);
    
    // Ensure price doesn't go below $0.01
    return Math.max(newPrice, 0.01);
  }

  /**
   * Fetch real-time price from Finnhub for a given ticker
   * Uses Finnhub /quote endpoint and returns the current price (c)
   * Falls back to null on any error so caller can use simulation instead
   * @param {string} ticker
   * @param {string} apiKey
   * @returns {Promise<number|null>}
   */
  async fetchRealPriceFromFinnhub(ticker, apiKey) {
    if (!apiKey) return null;

    const symbol = encodeURIComponent(ticker);
    const url = `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${apiKey}`;

    return new Promise((resolve) => {
      try {
        https
          .get(url, (res) => {
            let data = '';

            res.on('data', (chunk) => {
              data += chunk;
            });

            res.on('end', () => {
              try {
                const parsed = JSON.parse(data || '{}');
                // Finnhub returns current price in field "c"
                if (typeof parsed.c === 'number' && parsed.c > 0) {
                  resolve(parsed.c);
                } else {
                  resolve(null);
                }
              } catch (e) {
                console.error('Finnhub response parse error for', ticker, e.message);
                resolve(null);
              }
            });
          })
          .on('error', (err) => {
            console.error('Finnhub request error for', ticker, err.message);
            resolve(null);
          })
          .setTimeout(4000, function () {
            this.destroy();
            resolve(null);
          });
      } catch (error) {
        console.error('Finnhub fetch error for', ticker, error.message);
        resolve(null);
      }
    });
  }

  /**
   * Initialize sample forex rates
   */
  async initializeForexRates() {
    const sampleRates = {
      'USDINR': 83.12,
      'INRUSD': 0.012,
      'USDEUR': 0.85,
      'EURUSD': 1.18,
      'USDGBP': 0.79,
      'GBPUSD': 1.27,
      'USDJPY': 150.25,
      'JPYUSD': 0.0067,
      'USDCAD': 1.35,
      'CADUSD': 0.74,
      'USDAUD': 1.52,
      'AUDUSD': 0.66
    };

    await CurrencyService.updateRates(sampleRates);
    console.log('Sample forex rates initialized');
  }

  /**
   * Update forex rates with simulation
   */
  async updateForexRates() {
    try {
      const Forex = require('../models/Forex');
      const rates = await Forex.find({});

      for (const rate of rates) {
        // Simulate small changes (±0.1%)
        const changePercent = (Math.random() - 0.5) * 0.002;
        rate.rate = rate.rate * (1 + changePercent);
        rate.timestamp = new Date();
        await rate.save();
      }

      console.log(`Updated ${rates.length} forex rates`);
    } catch (error) {
      console.error('Error updating forex rates:', error);
    }
  }
}

module.exports = StockSimulation;
