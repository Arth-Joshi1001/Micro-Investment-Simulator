import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { FiArrowRight, FiRefreshCw } from 'react-icons/fi';
import toast from 'react-hot-toast';

const CurrencyConverter = () => {
  const [amount, setAmount] = useState('');
  const [fromCurrency, setFromCurrency] = useState('USD');
  const [toCurrency, setToCurrency] = useState('INR');
  const [convertedAmount, setConvertedAmount] = useState(null);
  const [exchangeRate, setExchangeRate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [currencies, setCurrencies] = useState([]);
  const { user } = useAuth();

  useEffect(() => {
    fetchCurrencies();
  }, []);

  const fetchCurrencies = async () => {
    try {
      const response = await axios.get('/api/forex');
      const uniqueCurrencies = [...new Set(
        response.data.flatMap(rate => [rate.base, rate.target])
      )].sort();
      setCurrencies(uniqueCurrencies);
    } catch (error) {
      console.error('Error fetching currencies:', error);
      // Fallback currencies
      setCurrencies(['USD', 'INR', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD']);
    }
  };

  const handleConvert = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (fromCurrency === toCurrency) {
      setConvertedAmount(parseFloat(amount));
      setExchangeRate(1);
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post('/api/forex/convert', {
        amount: parseFloat(amount),
        from: fromCurrency,
        to: toCurrency
      });

      setConvertedAmount(response.data.convertedAmount);
      setExchangeRate(response.data.exchangeRate);
      toast.success('Conversion completed');
    } catch (error) {
      console.error('Error converting currency:', error);
      toast.error(error.response?.data?.message || 'Conversion failed');
    } finally {
      setLoading(false);
    }
  };

  const swapCurrencies = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
    setConvertedAmount(null);
    setExchangeRate(null);
  };

  const formatCurrency = (amount, currency) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Currency Converter</h1>
        <p className="text-gray-600">Convert between different currencies using real-time exchange rates</p>
      </div>

      {/* Converter Card */}
      <div className="bg-white p-8 rounded-lg shadow-sm border">
        <div className="space-y-6">
          {/* Amount Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Amount
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-lg"
              placeholder="Enter amount"
            />
          </div>

          {/* Currency Selection */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                From
              </label>
              <select
                value={fromCurrency}
                onChange={(e) => setFromCurrency(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              >
                {currencies.map(currency => (
                  <option key={currency} value={currency}>{currency}</option>
                ))}
              </select>
            </div>

            <div className="flex justify-center">
              <button
                onClick={swapCurrencies}
                className="p-3 bg-gray-100 hover:bg-gray-200 rounded-full transition-colors"
                title="Swap currencies"
              >
                <FiArrowRight className="h-5 w-5 text-gray-600" />
              </button>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                To
              </label>
              <select
                value={toCurrency}
                onChange={(e) => setToCurrency(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              >
                {currencies.map(currency => (
                  <option key={currency} value={currency}>{currency}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Convert Button */}
          <button
            onClick={handleConvert}
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {loading ? (
              <>
                <FiRefreshCw className="h-5 w-5 mr-2 animate-spin" />
                Converting...
              </>
            ) : (
              'Convert Currency'
            )}
          </button>

          {/* Results */}
          {convertedAmount !== null && (
            <div className="bg-gray-50 p-6 rounded-lg">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Conversion Result</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Original Amount</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {formatCurrency(parseFloat(amount), fromCurrency)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-600 mb-1">Converted Amount</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {formatCurrency(convertedAmount, toCurrency)}
                  </p>
                </div>
              </div>

              {exchangeRate && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <p className="text-sm text-gray-600">
                    Exchange Rate: 1 {fromCurrency} = {exchangeRate.toFixed(4)} {toCurrency}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Quick Conversions */}
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Conversions</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { from: 'USD', to: 'INR', amount: 1 },
            { from: 'EUR', to: 'USD', amount: 1 },
            { from: 'GBP', to: 'USD', amount: 1 },
            { from: 'USD', to: 'EUR', amount: 100 },
            { from: 'INR', to: 'USD', amount: 1000 },
            { from: 'USD', to: 'JPY', amount: 1 }
          ].map((conversion, index) => (
            <div key={index} className="p-4 bg-gray-50 rounded-md">
              <p className="text-sm text-gray-600">
                {conversion.amount} {conversion.from} → {conversion.to}
              </p>
              <button
                onClick={() => {
                  setAmount(conversion.amount.toString());
                  setFromCurrency(conversion.from);
                  setToCurrency(conversion.to);
                  setConvertedAmount(null);
                  setExchangeRate(null);
                }}
                className="text-blue-600 hover:text-blue-800 text-sm font-medium mt-1"
              >
                Use this conversion
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CurrencyConverter;
