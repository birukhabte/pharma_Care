const mongoose = require('mongoose');

const poItemSchema = new mongoose.Schema({
  wholesaleProductId: { type: mongoose.Schema.Types.ObjectId, ref: 'WholesaleProduct', required: true },
  medicineId: { type: mongoose.Schema.Types.ObjectId, ref: 'Medicine', required: true },
  medicineName: { type: String, required: true },
  sku: { type: String, required: true },
  orderedQty: { type: Number, required: true, min: 1 },
  receivedQty: { type: Number, default: 0, min: 0 },
  purchasePrice: { type: Number, required: true, min: 0 },
  lineTotal: { type: Number, required: true, min: 0 }
});

const wholesalePurchaseOrderSchema = new mongoose.Schema({
  wholesalerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Wholesaler', required: true },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'WholesaleSupplier', required: true },
  warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse', required: true },
  poNumber: { type: String, required: true, unique: true },
  items: { type: [poItemSchema], required: true },
  subtotal: { type: Number, required: true, min: 0 },
  taxAmount: { type: Number, default: 0, min: 0 },
  shippingCost: { type: Number, default: 0, min: 0 },
  totalAmount: { type: Number, required: true, min: 0 },
  status: {
    type: String,
    enum: ['DRAFT', 'ORDERED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED'],
    default: 'ORDERED'
  },
  paymentStatus: {
    type: String,
    enum: ['UNPAID', 'PARTIALLY_PAID', 'PAID'],
    default: 'UNPAID'
  },
  paidAmount: { type: Number, default: 0, min: 0 },
  supplierInvoiceNumber: { type: String, default: '' },
  expectedDeliveryDate: { type: Date, default: null },
  notes: { type: String, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, {
  timestamps: true
});

wholesalePurchaseOrderSchema.index({ wholesalerId: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('WholesalePurchaseOrder', wholesalePurchaseOrderSchema);

