const mongoose = require('mongoose');

const wholesaleStockMovementSchema = new mongoose.Schema({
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
  toWarehouseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Warehouse',
    default: null
  },
  wholesaleBatchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WholesaleBatch',
    default: null
  },
  wholesaleProductId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WholesaleProduct',
    required: true
  },
  type: {
    type: String,
    enum: [
      'receive',
      'sale_reserve',
      'sale_dispatch',
      'sale_release',
      'transfer_out',
      'transfer_in',
      'adjustment',
      'damaged',
      'expired',
      'return_restock',
      'return_quarantine'
    ],
    required: true
  },
  quantity: {
    type: Number,
    required: true
  },
  previousQty: {
    type: Number,
    required: true
  },
  newQty: {
    type: Number,
    required: true
  },
  reason: {
    type: String,
    required: true,
    trim: true
  },
  referenceType: {
    type: String,
    enum: ['purchase_order', 'wholesale_order', 'transfer', 'adjustment', 'return', 'other'],
    default: 'other'
  },
  referenceId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null
  },
  referenceNumber: {
    type: String,
    default: ''
  },
  performedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  notes: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

wholesaleStockMovementSchema.index({ wholesalerId: 1, createdAt: -1 });
wholesaleStockMovementSchema.index({ wholesaleProductId: 1 });
wholesaleStockMovementSchema.index({ warehouseId: 1 });

module.exports = mongoose.model('WholesaleStockMovement', wholesaleStockMovementSchema);

