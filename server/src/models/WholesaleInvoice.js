const mongoose = require('mongoose');

const wholesaleInvoiceSchema = new mongoose.Schema({
  wholesalerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Wholesaler', required: true },
  invoiceNumber: { type: String, required: true, unique: true },
  invoiceType: { type: String, enum: ['CUSTOMER', 'SUPPLIER'], required: true },
  wholesaleOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'WholesaleOrder', default: null },
  wholesalePurchaseOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'WholesalePurchaseOrder', default: null },
  wholesaleCustomerId: { type: mongoose.Schema.Types.ObjectId, ref: 'WholesaleCustomer', default: null },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'WholesaleSupplier', default: null },
  partyName: { type: String, required: true },
  subtotal: { type: Number, required: true, min: 0 },
  taxAmount: { type: Number, default: 0, min: 0 },
  totalAmount: { type: Number, required: true, min: 0 },
  paidAmount: { type: Number, default: 0, min: 0 },
  balanceDue: { type: Number, required: true, min: 0 },
  dueDate: { type: Date, default: null },
  status: {
    type: String,
    enum: ['UNPAID', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'REFUNDED'],
    default: 'UNPAID'
  }
}, {
  timestamps: true
});

wholesaleInvoiceSchema.index({ wholesalerId: 1, invoiceType: 1, status: 1 });

module.exports = mongoose.model('WholesaleInvoice', wholesaleInvoiceSchema);

