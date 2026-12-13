const mongoose = require('mongoose');

const wholesalePaymentSchema = new mongoose.Schema({
  wholesalerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Wholesaler', required: true },
  paymentReference: { type: String, required: true, unique: true },
  direction: { type: String, enum: ['INBOUND', 'OUTBOUND', 'REFUND'], required: true },
  invoiceId: { type: mongoose.Schema.Types.ObjectId, ref: 'WholesaleInvoice', default: null },
  wholesaleOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'WholesaleOrder', default: null },
  wholesalePurchaseOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'WholesalePurchaseOrder', default: null },
  amount: { type: Number, required: true, min: 0 },
  paymentMethod: {
    type: String,
    enum: ['cash', 'bank_transfer', 'card', 'mobile', 'credit_note'],
    required: true
  },
  gatewayReference: { type: String, default: '' },
  status: {
    type: String,
    enum: ['PENDING_VERIFICATION', 'VERIFIED', 'FAILED'],
    default: 'PENDING_VERIFICATION'
  },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  verifiedAt: { type: Date, default: null },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  notes: { type: String, default: '' }
}, {
  timestamps: true
});

wholesalePaymentSchema.index({ wholesalerId: 1, createdAt: -1 });
wholesalePaymentSchema.index({ status: 1 });

module.exports = mongoose.model('WholesalePayment', wholesalePaymentSchema);

