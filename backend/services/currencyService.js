const Forex = require('../models/Forex');

class CurrencyService {
  /**
   * Convert amount from one currency to another
   * @param {number} amount - Amount to convert
   * @param {string} from - Source currency
   * @param {string} to - Target currency
   * @returns {Promise<number>} Converted amount
   */
  static async convert(amount, from, to) {
    if (from === to) return amount;
    
    try {
      // Try direct conversion first
      const directRate = await Forex.findOne({ 
        pair: from + to 
      }).sort({ timestamp: -1 });
      
      if (directRate) {
        return Math.round(amount * directRate.rate * 100) / 100; // Round to 2 decimal places
      }
      
      // Fallback: convert via USD
      const toUsdRate = await Forex.findOne({ 
        pair: from + 'USD' 
      }).sort({ timestamp: -1 });
      
      const fromUsdRate = await Forex.findOne({ 
        pair: 'USD' + to 
      }).sort({ timestamp: -1 });
      
      if (toUsdRate && fromUsdRate) {
        const usdAmount = amount * toUsdRate.rate;
        return Math.round(usdAmount * fromUsdRate.rate * 100) / 100;
      }
      
      throw new Error(`Exchange rate not found for ${from} to ${to}`);
    } catch (error) {
      console.error('Currency conversion error:', error);
      throw new Error('Currency conversion failed');
    }
  }

  /**
   * Get current exchange rate between two currencies
   * @param {string} from - Source currency
   * @param {string} to - Target currency
   * @returns {Promise<number>} Exchange rate
   */
  static async getRate(from, to) {
    if (from === to) return 1;
    
    const rate = await Forex.findOne({ 
      pair: from + to 
    }).sort({ timestamp: -1 });
    
    if (rate) return rate.rate;
    
    // Fallback via USD
    const toUsdRate = await Forex.findOne({ 
      pair: from + 'USD' 
    }).sort({ timestamp: -1 });
    
    const fromUsdRate = await Forex.findOne({ 
      pair: 'USD' + to 
    }).sort({ timestamp: -1 });
    
    if (toUsdRate && fromUsdRate) {
      return toUsdRate.rate * fromUsdRate.rate;
    }
    
    throw new Error(`Exchange rate not found for ${from} to ${to}`);
  }

  /**
   * Update exchange rates (for simulation)
   * @param {Object} rates - Object with currency pairs and rates
   */
  static async updateRates(rates) {
    const operations = Object.entries(rates).map(([pair, rate]) => ({
      updateOne: {
        filter: { pair },
        update: { 
          $set: { 
            pair,
            base: pair.substring(0, 3),
            target: pair.substring(3, 6),
            rate,
            timestamp: new Date()
          }
        },
        upsert: true
      }
    }));

    await Forex.bulkWrite(operations);
  }
}

module.exports = CurrencyService;
