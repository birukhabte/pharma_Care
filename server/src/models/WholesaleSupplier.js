const mongoose = require('mongoose');

const wholesaleSupplierSchema = new mongoose.Schema({
  wholesalerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Wholesaler',
    required: true
  },
  name: { type: String, required: true, trim: true },
  supplierType: {
    type: String,
    enum: ['manufacturer', 'distributor', 'importer', 'other'],
    default: 'manufacturer'
  },
  contactPerson: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  email: { type: String, trim: true, lowercase: true, default: '' },
  address: { type: String, trim: true, default: '' },
  region: { type: String, trim: true, default: '' },
  city: { type: String, trim: true, default: '' },
  registrationNumber: { type: String, trim: true, default: '' },
  licenseNumber: { type: String, trim: true, default: '' },
  tinNumber: { type: String, trim: true, default: '' },
  documents: [{ name: String, url: String }],
  paymentTerms: { type: String, default: 'Net 30' },
  outstandingBalance: { type: Number, default: 0 },
  status: { type: String, enum: ['active', 'inactive', 'suspended'], default: 'active' },
  notes: { type: String, default: '' }
}, {
  timestamps: true
});

wholesaleSupplierSchema.index({ wholesalerId: 1, status: 1 });

module.exports = mongoose.model('WholesaleSupplier', wholesaleSupplierSchema);

