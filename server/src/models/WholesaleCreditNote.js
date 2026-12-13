const mongoose = require('mongoose');

const wholesaleCreditNoteSchema = new mongoose.Schema({
  wholesalerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Wholesaler', required: true },
  creditNoteNumber: { type: String, required: true, unique: true },
  wholesaleCustomerId: { type: mongoose.Schema.Types.ObjectId, ref: 'WholesaleCustomer', required: true },
  wholesaleReturnId: { type: mongoose.Schema.Types.ObjectId, ref: 'WholesaleReturn', default: null },
  amount: { type: Number, required: true, min: 0 },
  reason: { type: String, required: true },
  status: { type: String, enum: ['ISSUED', 'APPLIED', 'CANCELLED'], default: 'ISSUED' },
  issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, {
  timestamps: true
});

wholesaleCreditNoteSchema.index({ wholesalerId: 1, createdAt: -1 });

module.exports = mongoose.model('WholesaleCreditNote', wholesaleCreditNoteSchema);

