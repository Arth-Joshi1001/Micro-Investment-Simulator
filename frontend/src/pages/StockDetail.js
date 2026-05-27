import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { FiTrendingUp, FiTrendingDown, FiArrowLeft, FiStar } from 'react-icons/fi';
import toast from 'react-hot-toast';

const StockDetail = () => {
  const { ticker } = useParams();
  const navigate = useNavigate();
  const [stock, setStock] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showBuyModal, setShowBuyModal] = useState(false);
  const [showSellModal, setShowSellModal] = useState(false);
  const [quantity, setQuantity] = useState('');
  const [portfolio, setPortfolio] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    fetchStockData();
    fetchPortfolio();
  }, [ticker]);

  const fetchStockData = async () => {
    try {
      setLoading(true);
      const [stockResponse, historyResponse] = await Promise.all([
        axios.get(`/api/stocks/${ticker}`),
        axios.get(`/api/stocks/${ticker}/history`)
      ]);
      setStock(stockResponse.data);
      setHistory(historyResponse.data.history || []);
    } catch (error) {
      console.error('Error fetching stock data:', error);
      toast.error('Failed to load stock data');
      navigate('/stocks');
    } finally {
      setLoading(false);
    }
  };

  const fetchPortfolio = async () => {
    try {
      const response = await axios.get('/api/portfolios');
      setPortfolio(response.data);
    } catch (error) {
      console.error('Error fetching portfolio:', error);
    }
  };

  const addToWatchlist = async () => {
    try {
      await axios.post('/api/watchlist/add', { ticker });
      toast.success('Added to watchlist');
    } catch (error) {
      console.error('Error adding to watchlist:', error);
      toast.error('Failed to add to watchlist');
    }
  };

  const handleBuy = () => {
    setShowBuyModal(true);
  };

  const handleSell = () => {
    setShowSellModal(true);
  };

  const executeBuy = async () => {
    if (!quantity || parseFloat(quantity) <= 0) {
      toast.error('Please enter a valid quantity');
      return;
    }

    try {
      await axios.post('/api/transactions/buy', {
        ticker: stock.ticker,
        quantity: parseFloat(quantity)
      });
      toast.success('Buy order executed successfully');
      setShowBuyModal(false);
      setQuantity('');
      fetchPortfolio();
    } catch (error) {
      console.error('Error executing buy order:', error);
      toast.error(error.response?.data?.message || 'Failed to execute buy order');
    }
  };

  const executeSell = async () => {
    if (!quantity || parseFloat(quantity) <= 0) {
      toast.error('Please enter a valid quantity');
      return;
    }

    try {
      await axios.post('/api/transactions/sell', {
        ticker: stock.ticker,
        quantity: parseFloat(quantity)
      });
      toast.success('Sell order executed successfully');
      setShowSellModal(false);
      setQuantity('');
      fetchPortfolio();
    } catch (error) {
      console.error('Error executing sell order:', error);
      toast.error(error.response?.data?.message || 'Failed to execute sell order');
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: user?.currency || 'USD',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const formatPercent = (value) => {
    return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
  };

  const getCurrentHolding = () => {
    return portfolio?.holdings?.find(h => h.ticker === ticker);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!stock) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Stock not found</h2>
        <button
          onClick={() => navigate('/stocks')}
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
        >
          Back to Stocks
        </button>
      </div>
    );
  }

  const currentHolding = getCurrentHolding();
  const priceChange = stock.lastPrice - (history[history.length - 1]?.price || stock.lastPrice);
  const priceChangePercent = history.length > 0 ? (priceChange / history[history.length - 1]?.price) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/stocks')}
            className="flex items-center text-gray-600 hover:text-gray-900"
          >
            <FiArrowLeft className="h-5 w-5 mr-2" />
            Back to Stocks
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{stock.ticker}</h1>
            <p className="text-gray-600">{stock.name}</p>
          </div>
        </div>
        <button
          onClick={addToWatchlist}
          className="text-gray-400 hover:text-yellow-500"
        >
          <FiStar className="h-6 w-6" />
        </button>
      </div>

      {/* Stock Info */}
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <p className="text-sm text-gray-600">Current Price</p>
            <p className="text-3xl font-bold text-gray-900">{formatCurrency(stock.lastPrice)}</p>
            <div className={`flex items-center mt-1 ${priceChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {priceChange >= 0 ? <FiTrendingUp className="h-4 w-4 mr-1" /> : <FiTrendingDown className="h-4 w-4 mr-1" />}
              <span className="text-sm font-medium">
                {formatCurrency(priceChange)} ({formatPercent(priceChangePercent)})
              </span>
            </div>
          </div>

          <div>
            <p className="text-sm text-gray-600">Currency</p>
            <p className="text-xl font-semibold text-gray-900">{stock.currency}</p>
          </div>

          <div>
            <p className="text-sm text-gray-600">Sector</p>
            <p className="text-xl font-semibold text-gray-900">{stock.metadata?.sector || 'N/A'}</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-4 mt-6">
          <button
            onClick={handleBuy}
            className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 transition-colors"
          >
            Buy Stock
          </button>
          {currentHolding && currentHolding.quantity > 0 && (
            <button
              onClick={handleSell}
              className="flex-1 bg-red-600 text-white py-3 px-4 rounded-md hover:bg-red-700 transition-colors"
            >
              Sell Stock
            </button>
          )}
        </div>

        {/* Current Holding */}
        {currentHolding && currentHolding.quantity > 0 && (
          <div className="mt-4 p-4 bg-gray-50 rounded-md">
            <h3 className="text-sm font-medium text-gray-900 mb-2">Your Holding</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600">Quantity:</span>
                <span className="ml-2 font-medium">{currentHolding.quantity.toFixed(3)}</span>
              </div>
              <div>
                <span className="text-gray-600">Avg Cost:</span>
                <span className="ml-2 font-medium">{formatCurrency(currentHolding.avgCost)}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Price History Chart Placeholder */}
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Price History</h3>
        {history.length > 0 ? (
          <div className="h-64 flex items-center justify-center text-gray-500">
            Chart visualization would go here (using Chart.js or similar)
          </div>
        ) : (
          <div className="text-center py-12 text-gray-500">
            No historical data available
          </div>
        )}
      </div>

      {/* Buy Modal */}
      {showBuyModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Buy {stock.ticker}
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Quantity
                </label>
                <input
                  type="number"
                  step="0.001"
                  min="0.001"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Enter quantity"
                />
              </div>

              <div className="bg-gray-50 p-3 rounded-md">
                <div className="flex justify-between text-sm">
                  <span>Price per share:</span>
                  <span>{formatCurrency(stock.lastPrice)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Total cost:</span>
                  <span className="font-medium">
                    {formatCurrency(stock.lastPrice * (parseFloat(quantity) || 0))}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowBuyModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={executeBuy}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Buy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sell Modal */}
      {showSellModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Sell {stock.ticker}
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Quantity (Max: {currentHolding?.quantity.toFixed(3) || 0})
                </label>
                <input
                  type="number"
                  step="0.001"
                  min="0.001"
                  max={currentHolding?.quantity || 0}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Enter quantity"
                />
              </div>

              <div className="bg-gray-50 p-3 rounded-md">
                <div className="flex justify-between text-sm">
                  <span>Price per share:</span>
                  <span>{formatCurrency(stock.lastPrice)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Total proceeds:</span>
                  <span className="font-medium">
                    {formatCurrency(stock.lastPrice * (parseFloat(quantity) || 0))}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowSellModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={executeSell}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
              >
                Sell
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StockDetail;
