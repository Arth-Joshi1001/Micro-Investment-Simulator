# Micro Investment Simulator

A comprehensive web-based platform for practicing cross-border micro-investing using mock stock data and forex rates. Built with React, Node.js, Express, and MongoDB.

## Features

### 🏦 **Core Functionality**
- **Real-time Stock Simulation**: Live price updates with random walk algorithm
- **Multi-Currency Support**: USD, INR, EUR, GBP, JPY, CAD, AUD with real-time forex conversion
- **Fractional Investing**: Support for micro-investments with fractional shares
- **Personalized Limits**: Daily and weekly spending limits with real-time enforcement
- **Portfolio Management**: Track holdings, P&L, and performance analytics

### 📊 **Analytics & Reporting**
- **Portfolio Dashboard**: Real-time portfolio value, P&L, and performance metrics
- **Asset Allocation**: Visual pie charts showing portfolio distribution
- **Transaction History**: Complete buy/sell transaction tracking
- **Performance Charts**: Historical portfolio value visualization
- **Export Functionality**: CSV export of transaction data

### 🔐 **Security & Authentication**
- **JWT Authentication**: Secure user authentication and session management
- **Password Hashing**: bcrypt encryption for password security
- **Rate Limiting**: API protection against abuse
- **Input Validation**: Comprehensive server-side validation

### 🎯 **User Experience**
- **Responsive Design**: Mobile-first design with Tailwind CSS
- **Real-time Updates**: WebSocket integration for live price updates
- **Intuitive Interface**: Clean, modern UI with smooth interactions
- **Watchlist Management**: Track favorite stocks
- **Settings Management**: Customizable currency and limits

## Tech Stack

### Backend
- **Node.js** with Express.js
- **MongoDB** with Mongoose ODM
- **Socket.io** for real-time communication
- **JWT** for authentication
- **bcryptjs** for password hashing
- **Helmet** for security headers

### Frontend
- **React 18** with functional components and hooks
- **React Router** for navigation
- **Tailwind CSS** for styling
- **Recharts** for data visualization
- **Axios** for API communication
- **Socket.io Client** for real-time updates
- **React Hot Toast** for notifications

## Quick Start

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or MongoDB Atlas)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd micro-investment-simulator
   ```

2. **Install backend dependencies**
   ```bash
   cd backend
   npm install
   ```

3. **Install frontend dependencies**
   ```bash
   cd ../frontend
   npm install
   ```

4. **Set up environment variables**
   
   Create a `.env` file in the backend directory:
   ```env
   MONGO_URI=mongodb://localhost:27017/microinvest
   JWT_SECRET=your-super-secret-jwt-key
   PORT=5000
   FRONTEND_URL=http://localhost:3000
   ```

5. **Seed the database**
   ```bash
   cd backend
   npm run seed
   ```

6. **Start the backend server**
   ```bash
   npm run dev
   ```

7. **Start the frontend development server**
   ```bash
   cd frontend
   npm start
   ```

8. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000

### Demo Accounts
- **Email**: demo@example.com, **Password**: demo123
- **Email**: arth@example.com, **Password**: demo123

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login

### User Management
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update user profile

### Stocks
- `GET /api/stocks` - List stocks with pagination and filters
- `GET /api/stocks/:ticker` - Get specific stock details

### Transactions
- `POST /api/transactions/buy` - Execute buy order
- `POST /api/transactions/sell` - Execute sell order
- `GET /api/transactions` - Get user transaction history

### Portfolio
- `GET /api/portfolios` - Get portfolio with current values and P&L

### Watchlist
- `GET /api/watchlist` - Get user watchlist
- `POST /api/watchlist/add` - Add stock to watchlist
- `DELETE /api/watchlist/remove/:ticker` - Remove stock from watchlist

### Analytics
- `GET /api/analytics/portfolio-summary` - Get portfolio analytics
- `GET /api/analytics/transaction-history` - Get transaction history with charts data
- `GET /api/analytics/top-performers` - Get top performing stocks

### Forex
- `GET /api/forex` - Get all forex rates
- `GET /api/forex/:pair` - Get specific forex rate
- `POST /api/forex/convert` - Convert currency

## Database Schema

### Users
```javascript
{
  email: String (unique, required),
  name: String (required),
  passwordHash: String (required),
  currency: String (enum: USD, INR, EUR, GBP, JPY, CAD, AUD),
  dailyLimit: Number (default: 1000),
  weeklyLimit: Number (default: 5000),
  createdAt: Date,
  role: String (enum: user, admin)
}
```

### Stocks
```javascript
{
  ticker: String (unique, required),
  name: String (required),
  lastPrice: Number (required, min: 0),
  currency: String (enum: USD, INR, EUR, GBP, JPY, CAD, AUD),
  lastUpdated: Date,
  metadata: {
    sector: String,
    exchange: String,
    marketCap: Number,
    volume: Number
  }
}
```

### Transactions
```javascript
{
  userId: ObjectId (ref: User),
  ticker: String (required),
  type: String (enum: BUY, SELL),
  quantity: Number (required, min: 0.001),
  pricePerUnit: Number (required, min: 0),
  currency: String (required),
  convertedAmountLocal: Number (required, min: 0),
  forexRate: Number (required, min: 0),
  createdAt: Date
}
```

### Portfolio
```javascript
{
  userId: ObjectId (ref: User, unique),
  holdings: [{
    ticker: String (required),
    quantity: Number (default: 0, min: 0),
    avgCost: Number (default: 0, min: 0),
    currency: String (required),
    lastUpdated: Date
  }],
  watchlist: [String],
  updatedAt: Date
}
```

### Forex Rates
```javascript
{
  pair: String (unique, required),
  base: String (required),
  target: String (required),
  rate: Number (required, min: 0),
  timestamp: Date
}
```

## Key Features Implementation

### Real-time Price Simulation
- Server-side random walk algorithm updates stock prices every 5 seconds
- WebSocket broadcasts price updates to connected clients
- Prices fluctuate within ±0.5% per update

### Currency Conversion
- Real-time forex rate management
- Automatic conversion between user's preferred currency and stock currency
- Fallback conversion via USD for unsupported pairs

### Limit Enforcement
- Real-time daily and weekly spending limit checks
- MongoDB aggregation queries for accurate limit calculation
- Prevents transactions that would exceed limits

### Portfolio Analytics
- Real-time P&L calculation for all holdings
- Asset allocation visualization
- Performance tracking and historical data

## Development

### Running Tests
```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test
```

### Building for Production
```bash
# Build frontend
cd frontend
npm run build

# Start production server
cd backend
npm start
```

### Database Management
```bash
# Seed database
cd backend
npm run seed

# Clear database
cd backend
node -e "require('./models'); require('mongoose').connection.dropDatabase()"
```

## Deployment

### Backend Deployment
1. Set up MongoDB Atlas or local MongoDB instance
2. Configure environment variables
3. Deploy to Heroku, Render, or AWS EC2
4. Set up PM2 for process management

### Frontend Deployment
1. Build the React app: `npm run build`
2. Deploy to Vercel, Netlify, or AWS S3
3. Configure environment variables for API URL

### Environment Variables
```env
# Backend
MONGO_URI=mongodb://localhost:27017/microinvest
JWT_SECRET=your-super-secret-jwt-key
PORT=5000
FRONTEND_URL=http://localhost:3000

# Frontend
REACT_APP_API_URL=http://localhost:5000
```

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Commit changes: `git commit -am 'Add feature'`
4. Push to branch: `git push origin feature-name`
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions, please open an issue in the GitHub repository.

---

**Note**: This is a simulation platform for educational purposes. No real money or actual stock trading is involved.
