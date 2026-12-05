const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  fullName: {
    type: String,
    required: true
  },
  phone: {
    type: String,
    trim: true
  },
  pharmacyName: {
    type: String,
    required: true
  },
  role: {
    type: String,
    required: true,
    enum: ['pharmacist', 'inventory_manager', 'admin', 'cashier', 'accountant']
  },
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active'
  },
  lastLogin: {
    type: Date
  },
  resetPasswordCode: {
    type: String
  },
  resetPasswordExpires: {
    type: Date
  }
}, {
  timestamps: true
});

userSchema.index({ status: 1 });

module.exports = mongoose.model('User', userSchema);
