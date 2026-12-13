const mongoose = require('mongoose');

const wholesaleBatchSchema = new mongoose.Schema({
  wholesalerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Wholesaler',
    required: true
  },
  warehouseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Warehouse',
    required: true
  },
  wholesaleProductId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WholesaleProduct',
    required: true
  },
  medicineId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Medicine',
    required: true
  },
  batchNumber: {
    type: String,
    required: true,
    trim: true
  },
  manufacturingDate: {
    type: Date,
    default: null
  },
  expiryDate: {
    type: Date,
    required: true
  },
  purchasePrice: {
    type: Number,
    required: true,
    min: 0
  },
  sellingPrice: {
    type: Number,
    required: true,
    min: 0
  },
  quantity: {
    type: Number,
    required: true,
    min: 0
  },
  availableQty: {
    type: Number,
    required: true,
    min: 0
  },
  reservedQty: {
    type: Number,
    default: 0,
    min: 0
  },
  damagedQty: {
    type: Number,
    default: 0,
    min: 0
  },
  quarantinedQty: {
    type: Number,
    default: 0,
    min: 0
  },
  supplierId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WholesaleSupplier',
    default: null
  },
  supplierName: {
    type: String,
    trim: true,
    default: ''
  },
  status: {
    type: String,
    enum: ['active', 'expiring_soon', 'expired', 'quarantined', 'recalled', 'depleted'],
    default: 'active'
  }
}, {
  timestamps: true
});

wholesaleBatchSchema.index(
  { wholesalerId: 1, warehouseId: 1, wholesaleProductId: 1, batchNumber: 1 },
  { unique: true }
);
wholesaleBatchSchema.index({ wholesalerId: 1, expiryDate: 1, status: 1 });
wholesaleBatchSchema.index({ wholesaleProductId: 1, status: 1, availableQty: 1 });

module.exports = mongoose.model('WholesaleBatch', wholesaleBatchSchema);

