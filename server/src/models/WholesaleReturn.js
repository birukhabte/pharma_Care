const mongoose = require('mongoose');

const returnItemSchema = new mongoose.Schema({
  wholesaleProductId: { type: mongoose.Schema.Types.ObjectId, ref: 'WholesaleProduct', required: true },
  medicineName: { type: String, required: true },
  batchNumber: { type: String, default: '' },
  requestedQty: { type: Number, required: true, min: 1 },
  inspectedQty: { type: Number, default: 0, min: 0 },
  unitPrice: { type: Number, required: true, min: 0 },
  reason: {
    type: String,
    enum: ['damaged', 'incorrect_product', 'incorrect_quantity', 'expired', 'near_expiry', 'other'],
    required: true
  },
  disposition: {
    type: String,
    enum: ['pending', 'restock', 'quarantine', 'damaged', 'expired'],
    default: 'pending'
  },
  inspectionNotes: { type: String, default: '' }
});

const wholesaleReturnSchema = new mongoose.Schema({
  wholesalerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Wholesaler', required: true },
  wholesaleOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'WholesaleOrder', required: true },
  pharmacyUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  wholesaleCustomerId: { type: mongoose.Schema.Types.ObjectId, ref: 'WholesaleCustomer', required: true },
  returnNumber: { type: String, required: true, unique: true },
  items: { type: [returnItemSchema], required: true },
  totalReturnAmount: { type: Number, default: 0, min: 0 },
  status: {
    type: String,
    enum: ['REQUESTED', 'APPROVED', 'REJECTED', 'RECEIVED', 'INSPECTED', 'COMPLETED'],
    default: 'REQUESTED'
  },
  resolution: {
    type: String,
    enum: ['none', 'refund', 'replacement', 'credit_note'],
    default: 'none'
  },
  rejectionReason: { type: String, default: '' },
  notes: { type: String, default: '' },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  inspectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
}, {
  timestamps: true
});

wholesaleReturnSchema.index({ wholesalerId: 1, status: 1, createdAt: -1 });
wholesaleReturnSchema.index({ pharmacyUserId: 1 });

module.exports = mongoose.model('WholesaleReturn', wholesaleReturnSchema);

