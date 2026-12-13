const mongoose = require('mongoose');

const wholesaleCustomerSchema = new mongoose.Schema({
  wholesalerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Wholesaler',
    required: true
  },
  pharmacyUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  pharmacyName: {
    type: String,
    required: true,
    trim: true
  },
  registrationNumber: {
    type: String,
    trim: true,
    default: ''
  },
  licenseNumber: {
    type: String,
    trim: true,
    default: ''
  },
  contactPerson: {
    type: String,
    required: true,
    trim: true
  },
  phone: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
    default: ''
  },
  address: {
    type: String,
    trim: true,
    default: ''
  },
  region: {
    type: String,
    trim: true,
    default: ''
  },
  city: {
    type: String,
    trim: true,
    default: ''
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'blocked'],
    default: 'pending'
  },
  creditLimit: {
    type: Number,
    default: 0,
    min: 0
  },
  outstandingBalance: {
    type: Number,
    default: 0,
    min: 0
  },
  paymentTermsDays: {
    type: Number,
    default: 30,
    min: 0
  },
  notes: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

wholesaleCustomerSchema.index({ wholesalerId: 1, status: 1 });
wholesaleCustomerSchema.index(
  { wholesalerId: 1, pharmacyUserId: 1 },
  { unique: true, partialFilterExpression: { pharmacyUserId: { $type: 'objectId' } } }
);

module.exports = mongoose.model('WholesaleCustomer', wholesaleCustomerSchema);

