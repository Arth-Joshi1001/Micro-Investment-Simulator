const mongoose = require('mongoose');
const Forex = require('../models/Forex');
const User = require('../models/User');
require('dotenv').config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/microinvest';

const sampleForexRates = [
  { pair: 'USDINR', base: 'USD', target: 'INR', rate: 83.12 },
  { pair: 'INRUSD', base: 'INR', target: 'USD', rate: 0.012 },
  { pair: 'USDEUR', base: 'USD', target: 'EUR', rate: 0.85 },
  { pair: 'EURUSD', base: 'EUR', target: 'USD', rate: 1.18 },
  { pair: 'USDGBP', base: 'USD', target: 'GBP', rate: 0.79 },
  { pair: 'GBPUSD', base: 'GBP', target: 'USD', rate: 1.27 },
  { pair: 'USDJPY', base: 'USD', target: 'JPY', rate: 150.25 },
  { pair: 'JPYUSD', base: 'JPY', target: 'USD', rate: 0.0067 },
  { pair: 'USDCAD', base: 'USD', target: 'CAD', rate: 1.35 },
  { pair: 'CADUSD', base: 'CAD', target: 'USD', rate: 0.74 },
  { pair: 'USDAUD', base: 'USD', target: 'AUD', rate: 1.52 },
  { pair: 'AUDUSD', base: 'AUD', target: 'USD', rate: 0.66 },
  { pair: 'EURINR', base: 'EUR', target: 'INR', rate: 90.15 },
  { pair: 'INREUR', base: 'INR', target: 'EUR', rate: 0.011 },
  { pair: 'GBPINR', base: 'GBP', target: 'INR', rate: 105.20 },
  { pair: 'INRGBP', base: 'INR', target: 'GBP', rate: 0.0095 }
];

const sampleUsers = [
  {
    email: 'demo@example.com',
    name: 'Demo User',
    passwordHash: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/9KzKz2a', // password: demo123
    currency: 'USD',
    dailyLimit: 1000,
    weeklyLimit: 5000
  },
  {
    email: 'arth@example.com',
    name: 'Arth Joshi',
    passwordHash: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/9KzKz2a', // password: demo123
    currency: 'INR',
    dailyLimit: 50000,
    weeklyLimit: 250000
  }
];

async function seedDatabase() {
  try {
    // Connect to MongoDB
    await mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to MongoDB');

    // Clear existing data
    await Forex.deleteMany({});
    await User.deleteMany({});
    console.log('Cleared existing data');

    // Insert forex rates
    await Forex.insertMany(sampleForexRates);
    console.log(`Inserted ${sampleForexRates.length} forex rates`);

    // Insert sample users one by one to handle unique constraint issues
    for (const user of sampleUsers) {
      try {
        await User.create(user);
      } catch (error) {
        console.log(`Skipping duplicate user: ${user.email}`);
      }
    }
    console.log(`Processed ${sampleUsers.length} users`);

    console.log('Database seeded successfully!');
    console.log('\nSample users:');
    console.log('Email: demo@example.com, Password: demo123');
    console.log('Email: arth@example.com, Password: demo123');

  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed');
  }
}

// Run the seed function
seedDatabase();
