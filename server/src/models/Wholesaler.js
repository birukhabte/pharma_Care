const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  url: { type: String, required: true, trim: true },
  mimeType: { type: String, trim: true },
  uploadedAt: { type: Date, default: Date.now }
}, { _id: false });

const wholesalerSchema = new mongoose.Schema({
  ownerUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  businessName: {
    type: String,
    required: true,
    trim: true
  },
  registrationNumber: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  wholesaleLicenseNumber: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  tinNumber: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  businessEmail: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  businessPhone: {
    type: String,
    required: true,
    trim: true
  },
  address: {
    type: String,
    required: true,
    trim: true
  },
  region: {
    type: String,
    required: true,
    trim: true
  },
  city: {
    type: String,
    required: true,
    trim: true
  },
  contactPerson: {
    type: String,
    required: true,
    trim: true
  },
  licenseDocument: {
    type: documentSchema,
    default: null
  },
  supportingDocuments: {
    type: [documentSchema],
    default: []
  },
  logo: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED'],
    default: 'PENDING'
  },
  rejectionReason: {
    type: String,
    trim: true,
    default: ''
  },
  suspensionReason: {
    type: String,
    trim: true,
    default: ''
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  reviewedAt: {
    type: Date,
    default: null
  },
  approvedAt: {
    type: Date,
    default: null
  },
  settings: {
    defaultTaxRate: { type: Number, default: 15, min: 0, max: 100 },
    defaultDeliveryFee: { type: Number, default: 0, min: 0 },
    lowStockThreshold: { type: Number, default: 20, min: 0 },
    expiryAlertDays: { type: Number, default: 90, min: 0 },
    autoApproveCustomers: { type: Boolean, default: false }
  }
}, {
  timestamps: true
});

wholesalerSchema.index({ status: 1 });
wholesalerSchema.index({ businessName: 1 });
wholesalerSchema.index({ region: 1, city: 1 });
wholesalerSchema.index({ ownerUserId: 1 });

module.exports = mongoose.model('Wholesaler', wholesalerSchema);

