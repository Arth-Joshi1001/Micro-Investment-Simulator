const mongoose = require('mongoose');

async function dropIndex() {
  try {
    await mongoose.connect('mongodb://localhost:27017/microinvest');
    const db = mongoose.connection.db;
    await db.collection('stocks').dropIndex('symbol_1');
    console.log('Dropped symbol_1 index successfully');
  } catch (error) {
    console.error('Error dropping index:', error);
  } finally {
    await mongoose.disconnect();
  }
}

dropIndex();
