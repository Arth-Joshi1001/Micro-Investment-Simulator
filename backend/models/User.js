const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  email: { 
    type: String, 
    required: true, 
    unique: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  name: { type: String, required: true, trim: true },
  passwordHash: { type: String, required: true },
  currency: { 
    type: String, 
    default: 'USD',
    enum: ['USD', 'INR', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD']
  },
  dailyLimit: { type: Number, default: 1000, min: 0 },
  weeklyLimit: { type: Number, default: 5000, min: 0 },
  virtualBalance: { type: Number, default: 10000, min: 0 }, // Fake money for simulation
  createdAt: { type: Date, default: Date.now },
  role: { type: String, default: 'user', enum: ['user', 'admin'] }
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('passwordHash')) return next();
  try {
    this.passwordHash = await bcrypt.hash(this.passwordHash, 12);
    next();
  } catch (error) {
    next(error);
  }
});

// Method to check password
userSchema.methods.checkPassword = async function(password) {
  return await bcrypt.compare(password, this.passwordHash);
};

// Indexes for performance
userSchema.index({ email: 1 });
userSchema.index({ createdAt: 1 });

module.exports = mongoose.model('User', userSchema);
