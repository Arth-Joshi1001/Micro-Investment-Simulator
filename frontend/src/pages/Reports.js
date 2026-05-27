import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { FiDownload, FiFileText, FiTrendingUp } from 'react-icons/fi';
import toast from 'react-hot-toast';

const Reports = () => {
  const [analytics, setAnalytics] = useState(null);
  const [transactionHistory, setTransactionHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    fetchReportsData();
  }, []);

  const fetchReportsData = async () => {
    try {
      setLoading(true);
      const [analyticsRes, historyRes] = await Promise.all([
        axios.get('/api/analytics/portfolio-summary'),
        axios.get('/api/analytics/transaction-history')
      ]);
      setAnalytics(analyticsRes.data);
      setTransactionHistory(historyRes.data);
    } catch (error) {
      console.error('Error fetching reports data:', error);
      toast.error('Failed to load reports data');
    } finally {
      setLoading(false);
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

  const generatePortfolioReport = async () => {
    try {
      const response = await axios.get('/api/reports/portfolio');
      const report = response.data;

      // Create a simple text report (could be enhanced with PDF library)
      const reportText = `
Portfolio Report - ${new Date(report.generatedAt).toLocaleDateString()}

User: ${report.user.name} (${report.user.email})
Currency: ${report.user.currency}

Portfolio Summary:
- Total Value: ${formatCurrency(report.portfolio.totalValue)}
- Total Cost: ${formatCurrency(report.portfolio.totalCost)}
- Total P&L: ${formatCurrency(report.portfolio.totalPnL)} (${report.portfolio.totalPnLPercent.toFixed(2)}%)
- Daily P&L: ${formatCurrency(report.portfolio.dailyPnL)}
- Weekly P&L: ${formatCurrency(report.portfolio.weeklyPnL)}
- Holdings Count: ${report.portfolio.holdingsCount}

Holdings:
${report.holdings.map(h => `- ${h.ticker}: ${h.quantity} shares @ ${formatCurrency(h.currentPrice)} (P&L: ${formatCurrency(h.pnl)})`).join('\n')}

Recent Transactions (${report.summary.period}):
${report.recentTransactions.slice(0, 10).map(t => `- ${new Date(t.date).toLocaleDateString()}: ${t.type} ${t.quantity} ${t.ticker} @ ${formatCurrency(t.pricePerUnit)}`).join('\n')}
      `;

      const blob = new Blob([reportText], { type: 'text/plain' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `portfolio-report-${new Date().toISOString().split('T')[0]}.txt`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('Portfolio report downloaded');
    } catch (error) {
      console.error('Error generating portfolio report:', error);
      toast.error('Failed to generate report');
    }
  };

  const exportToCSV = () => {
    if (!transactionHistory?.transactions) return;

    const headers = ['Date', 'Ticker', 'Type', 'Quantity', 'Price', 'Amount', 'Currency'];
    const csvContent = [
      headers.join(','),
      ...transactionHistory.transactions.map(t => [
        new Date(t.createdAt).toLocaleDateString(),
        t.ticker,
        t.type,
        t.quantity,
        t.pricePerUnit,
        t.amount,
        t.currency
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transactions-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
          <p className="text-gray-600">Your investment performance and transaction history</p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={generatePortfolioReport}
            className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 flex items-center"
          >
            <FiFileText className="h-4 w-4 mr-2" />
            Portfolio Report
          </button>
          <button
            onClick={exportToCSV}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 flex items-center"
          >
            <FiDownload className="h-4 w-4 mr-2" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Performance Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <FiTrendingUp className="h-6 w-6 text-blue-600" />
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
              <FiFileText className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Transactions</p>
              <p className="text-2xl font-semibold text-gray-900">
                {transactionHistory?.summary?.totalTransactions || 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Transaction History */}
      <div className="bg-white rounded-lg shadow-sm border">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Transaction History</h3>
        </div>
        
        {transactionHistory?.transactions?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ticker
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Quantity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Price
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {transactionHistory.transactions.map((transaction, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(transaction.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {transaction.ticker}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        transaction.type === 'BUY' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {transaction.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {transaction.quantity.toFixed(3)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatCurrency(transaction.pricePerUnit)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatCurrency(transaction.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12">
            <FiFileText className="h-12 w-12 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No transactions yet</h3>
            <p className="text-gray-500">Start investing to see your transaction history here</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Reports;