const express = require('express');
const router = express.Router();
const User = require('../models/User');
const verifyToken = require('./auth').verifyToken;

// Get user profile (protected)
router.get('/profile', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Update user profile (protected)
router.put('/profile', verifyToken, async (req, res) => {
  try {
    const { name, currency, dailyLimit, weeklyLimit } = req.body;
    
    const updateData = {};
    if (name) updateData.name = name;
    if (currency) updateData.currency = currency;
    if (dailyLimit !== undefined) updateData.dailyLimit = dailyLimit;
    if (weeklyLimit !== undefined) updateData.weeklyLimit = weeklyLimit;

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      updateData,
      { new: true, runValidators: true }
    ).select('-passwordHash');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get all users (admin only - for demo purposes)
router.get('/', async (req, res) => {
  try {
    const users = await User.find().select('-passwordHash');
    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

module.exports = router;
