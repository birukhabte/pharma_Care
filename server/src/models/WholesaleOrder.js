const mongoose = require('mongoose');

const batchAllocationSchema = new mongoose.Schema({
  wholesaleBatchId: { type: mongoose.Schema.Types.ObjectId, ref: 'WholesaleBatch', required: true },
  warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse', required: true },
  batchNumber: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  expiryDate: { type: Date, required: true }
}, { _id: false });

const orderItemSchema = new mongoose.Schema({
  wholesaleProductId: { type: mongoose.Schema.Types.ObjectId, ref: 'WholesaleProduct', required: true },
  medicineId: { type: mongoose.Schema.Types.ObjectId, ref: 'Medicine', required: true },
  medicineName: { type: String, required: true },
  sku: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  basePrice: { type: Number, required: true, min: 0 },
  unitPrice: { type: Number, required: true, min: 0 },
  discountAmount: { type: Number, default: 0, min: 0 },
  taxAmount: { type: Number, default: 0, min: 0 },
  lineTotal: { type: Number, required: true, min: 0 },
  batchAllocations: { type: [batchAllocationSchema], default: [] },
  pendingQuantityProposal: {
    proposedQty: { type: Number, default: null },
    reason: { type: String, default: '' },
    proposedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    proposedAt: { type: Date, default: null },
    status: { type: String, enum: ['NONE', 'PENDING', 'APPROVED', 'REJECTED'], default: 'NONE' }
  }
});

const orderHistorySchema = new mongoose.Schema({
  status: { type: String, required: true },
  action: { type: String, required: true },
  note: { type: String, default: '' },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  performedByName: { type: String, default: 'System' },
  timestamp: { type: Date, default: Date.now }
}, { _id: false });

const wholesaleOrderSchema = new mongoose.Schema({
  wholesalerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Wholesaler',
    required: true
  },
  pharmacyUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  wholesaleCustomerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WholesaleCustomer',
    required: true
  },
  pharmacyName: {
    type: String,
    required: true
  },
  orderNumber: {
    type: String,
    required: true,
    unique: true
  },
  items: {
    type: [orderItemSchema],
    required: true
  },
  subtotal: { type: Number, required: true, min: 0 },
  discountTotal: { type: Number, default: 0, min: 0 },
  taxTotal: { type: Number, default: 0, min: 0 },
  deliveryFee: { type: Number, default: 0, min: 0 },
  totalAmount: { type: Number, required: true, min: 0 },
  status: {
    type: String,
    enum: [
      'PENDING',
      'CONFIRMED',
      'PROCESSING',
      'PACKED',
      'DISPATCHED',
      'DELIVERED',
      'COMPLETED',
      'CANCELLED',
      'REJECTED',
      'RETURN_REQUESTED',
      'RETURNED'
    ],
    default: 'PENDING'
  },
  paymentStatus: {
    type: String,
    enum: ['UNPAID', 'PARTIALLY_PAID', 'PAID', 'REFUNDED'],
    default: 'UNPAID'
  },
  paidAmount: { type: Number, default: 0, min: 0 },
  deliveryAddress: { type: String, default: '' },
  notes: { type: String, default: '' },
  rejectionReason: { type: String, default: '' },
  cancellationReason: { type: String, default: '' },
  history: { type: [orderHistorySchema], default: [] }
}, {
  timestamps: true
});

wholesaleOrderSchema.index({ wholesalerId: 1, status: 1, createdAt: -1 });
wholesaleOrderSchema.index({ pharmacyUserId: 1, createdAt: -1 });
wholesaleOrderSchema.index({ wholesaleCustomerId: 1 });

module.exports = mongoose.model('WholesaleOrder', wholesaleOrderSchema);

