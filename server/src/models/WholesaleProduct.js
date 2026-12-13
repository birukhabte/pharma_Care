const mongoose = require('mongoose');

const wholesaleProductSchema = new mongoose.Schema({
  wholesalerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Wholesaler',
    required: true
  },
  medicineId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Medicine',
    required: true
  },
  sku: {
    type: String,
    required: true,
    trim: true
  },
  barcode: {
    type: String,
    trim: true,
    default: ''
  },
  brandName: {
    type: String,
    trim: true,
    default: ''
  },
  wholesaleCategory: {
    type: String,
    trim: true,
    default: ''
  },
  unitOfMeasurement: {
    type: String,
    trim: true,
    default: 'Pack'
  },
  packaging: {
    baseUnit: { type: String, trim: true, default: 'Tablet' },
    levels: [{
      name: { type: String, required: true, trim: true },
      conversionFactor: { type: Number, required: true, min: 1 }
    }],
    sellingUnit: { type: String, trim: true, default: 'Pack' },
    packSummary: { type: String, trim: true, default: '' }
  },
  description: {
    type: String,
    trim: true,
    default: ''
  },
  images: {
    type: [String],
    default: []
  },
  coldChain: {
    type: Boolean,
    default: false
  },
  vatExempt: {
    type: Boolean,
    default: false
  },
  efdaRegistrationNumber: {
    type: String,
    trim: true,
    default: ''
  },
  efdaExpiryDate: {
    type: Date,
    default: null
  },
  prescriptionRequired: {
    type: Boolean,
    default: true
  },
  wholesalePrice: {
    type: Number,
    required: true,
    min: 0
  },
  moq: {
    type: Number,
    required: true,
    default: 1,
    min: 1
  },
  availableQty: {
    type: Number,
    default: 0,
    min: 0
  },
  reservedQty: {
    type: Number,
    default: 0,
    min: 0
  },
  reorderLevel: {
    type: Number,
    default: 20,
    min: 0
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'archived'],
    default: 'inactive'
  }
}, {
  timestamps: true
});

wholesaleProductSchema.index({ wholesalerId: 1, medicineId: 1, unitOfMeasurement: 1 }, { unique: true });
wholesaleProductSchema.index({ wholesalerId: 1, sku: 1 }, { unique: true });
wholesaleProductSchema.index({ wholesalerId: 1, status: 1 });
wholesaleProductSchema.index({ medicineId: 1, status: 1 });

module.exports = mongoose.model('WholesaleProduct', wholesaleProductSchema);

