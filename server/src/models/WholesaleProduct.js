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
  unitOfMeasurement: {
    type: String,
    trim: true,
    default: 'Pack'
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
    default: 'active'
  }
}, {
  timestamps: true
});

wholesaleProductSchema.index({ wholesalerId: 1, medicineId: 1 }, { unique: true });
wholesaleProductSchema.index({ wholesalerId: 1, sku: 1 }, { unique: true });
wholesaleProductSchema.index({ wholesalerId: 1, status: 1 });
wholesaleProductSchema.index({ medicineId: 1, status: 1 });

module.exports = mongoose.model('WholesaleProduct', wholesaleProductSchema);

