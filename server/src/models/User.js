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
    required: function () {
      return this.accountType !== 'WHOLESALER';
    },
    default: ''
  },
  accountType: {
    type: String,
    enum: ['PHARMACY', 'WHOLESALER', 'PLATFORM_ADMIN'],
    default: 'PHARMACY'
  },
  wholesalerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Wholesaler',
    default: null
  },
  role: {
    type: String,
    required: true,
    enum: [
      'pharmacist',
      'inventory_manager',
      'admin',
      'cashier',
      'accountant',
      'wholesaler_owner',
      'warehouse_manager',
      'inventory_officer',
      'sales_officer',
      'order_manager',
      'delivery_manager'
    ]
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
