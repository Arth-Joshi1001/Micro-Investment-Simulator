import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { FiTrendingUp, FiTrendingDown, FiDollarSign, FiPieChart, FiStar, FiPlus } from 'react-icons/fi';
import toast from 'react-hot-toast';

const Dashboard = () => {
  const [portfolio, setPortfolio] = useState(null);
  const [watchlist, setWatchlist] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useEffect(() => {
    if (socket) {
      socket.on('priceUpdate', () => {
        // Refresh portfolio data when prices update
        fetchPortfolioData();
      });
    }

    return () => {
      if (socket) {
        socket.off('priceUpdate');
      }
    };
  }, [socket]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [portfolioRes, watchlistRes, analyticsRes] = await Promise.all([
        axios.get('/api/portfolios'),
        axios.get('/api/watchlist'),
        axios.get('/api/analytics/portfolio-summary')
      ]);

      setPortfolio(portfolioRes.data);
      setWatchlist(watchlistRes.data.stocks || []);
      setAnalytics(analyticsRes.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const fetchPortfolioData = async () => {
    try {
      const [portfolioRes, analyticsRes] = await Promise.all([
        axios.get('/api/portfolios'),
        axios.get('/api/analytics/portfolio-summary')
      ]);
      setPortfolio(portfolioRes.data);
      setAnalytics(analyticsRes.data);
    } catch (error) {
      console.error('Error fetching portfolio data:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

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

  // Fetch stock history for moving average chart
  const [stockHistory, setStockHistory] = useState([]);

  useEffect(() => {
    const fetchStockHistory = async () => {
      if (portfolio?.holdings?.length > 0) {
        try {
          const ticker = portfolio.holdings[0].ticker; // Use first holding for demo
          const response = await axios.get(`/api/stocks/${ticker}/history?days=7`);
          setStockHistory(response.data.history);
        } catch (error) {
          console.error('Error fetching stock history:', error);
        }
      }
    };

    fetchStockHistory();
  }, [portfolio]);

  // Sample data for portfolio value chart (could be enhanced with real trends)
  const portfolioChartData = [
    { date: '2024-01-01', value: analytics?.totalValue * 0.95 || 1000 },
    { date: '2024-01-02', value: analytics?.totalValue * 0.98 || 1050 },
    { date: '2024-01-03', value: analytics?.totalValue * 1.02 || 1100 },
    { date: '2024-01-04', value: analytics?.totalValue * 0.99 || 1080 },
    { date: '2024-01-05', value: analytics?.totalValue || 1150 },
  ];

  const pieData = analytics?.assetAllocation?.slice(0, 5) || [];
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600">Welcome back, {user?.name}!</p>
      </div>

      {/* Portfolio Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <FiDollarSign className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Value</p>
              <p className="text-2xl font-semibold text-gray-900">
                {formatCurrency(analytics?.totalValue || 0)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <FiTrendingUp className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total P&L</p>
              <p className={`text-2xl font-semibold ${analytics?.totalPnL >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(analytics?.totalPnL || 0)}
              </p>
              <p className={`text-sm ${analytics?.totalPnLPercent >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatPercent(analytics?.totalPnLPercent || 0)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <FiTrendingUp className="h-6 w-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Daily P&L</p>
              <p className={`text-2xl font-semibold ${analytics?.dailyPnL >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(analytics?.dailyPnL || 0)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <FiPieChart className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Holdings</p>
              <p className="text-2xl font-semibold text-gray-900">
                {portfolio?.holdings?.length || 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Portfolio Value Chart */}
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Portfolio Value</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={portfolioChartData}>
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip formatter={(value) => [formatCurrency(value), 'Value']} />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Stock Price with Moving Average */}
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Stock Price Trend</h3>
          {stockHistory.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stockHistory}>
                  <XAxis
                    dataKey="timestamp"
                    tickFormatter={(timestamp) => new Date(timestamp).toLocaleDateString()}
                  />
                  <YAxis />
                  <Tooltip
                    labelFormatter={(timestamp) => new Date(timestamp).toLocaleString()}
                    formatter={(value, name) => [
                      formatCurrency(value),
                      name === 'price' ? 'Price' : 'Moving Avg'
                    ]}
                  />
                  <Line
                    type="monotone"
                    dataKey="price"
                    stroke="#3B82F6"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="movingAvg"
                    stroke="#EF4444"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-500">
              No stock data to display
            </div>
          )}
        </div>
      </div>

      {/* Holdings and Watchlist Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Holdings */}
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Recent Holdings</h3>
            <button
              onClick={() => navigate('/portfolio')}
              className="text-blue-600 hover:text-blue-500 text-sm font-medium"
            >
              View All
            </button>
          </div>
          {portfolio?.holdings?.length > 0 ? (
            <div className="space-y-3">
              {portfolio.holdings.slice(0, 5).map((holding, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">{holding.ticker}</p>
                    <p className="text-sm text-gray-600">{holding.quantity} shares</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-gray-900">
                      {formatCurrency(holding.currentValue || 0)}
                    </p>
                    <p className={`text-sm ${holding.pnl >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {formatPercent(holding.pnlPercent || 0)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <FiPieChart className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No holdings yet</p>
              <button
                onClick={() => navigate('/stocks')}
                className="mt-2 text-blue-600 hover:text-blue-500 text-sm font-medium"
              >
                Start investing
              </button>
            </div>
          )}
        </div>

        {/* Watchlist */}
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Watchlist</h3>
            <button
              onClick={() => navigate('/watchlist')}
              className="text-blue-600 hover:text-blue-500 text-sm font-medium"
            >
              Manage
            </button>
          </div>
          {watchlist.length > 0 ? (
            <div className="space-y-3">
              {watchlist.slice(0, 5).map((stock, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">{stock.ticker}</p>
                    <p className="text-sm text-gray-600">{stock.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-gray-900">
                      {formatCurrency(stock.lastPrice || 0)}
                    </p>
                    <p className="text-sm text-gray-600">{stock.currency}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <FiStar className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No stocks in watchlist</p>
              <button
                onClick={() => navigate('/stocks')}
                className="mt-2 text-blue-600 hover:text-blue-500 text-sm font-medium"
              >
                Add stocks
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
