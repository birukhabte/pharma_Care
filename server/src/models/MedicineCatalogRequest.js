const mongoose = require('mongoose');

const medicineCatalogRequestSchema = new mongoose.Schema({
  wholesalerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Wholesaler',
    required: true
  },
  requestedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: { type: String, required: true, trim: true },
  genericName: { type: String, trim: true, default: '' },
  strength: { type: String, trim: true, default: '' },
  dosageForm: { type: String, trim: true, default: 'Tablet' },
  manufacturer: { type: String, trim: true, default: '' },
  category: { type: String, trim: true, default: 'General' },
  schedule: { type: String, enum: ['OTC', 'H', 'H1', 'X', 'G'], default: 'H' },
  controlled: { type: Boolean, default: false },
  efdaRegistrationNumber: { type: String, trim: true, default: '' },
  efdaExpiryDate: { type: Date, default: null },
  notes: { type: String, trim: true, default: '' },
  status: {
    type: String,
    enum: ['PENDING', 'APPROVED', 'REJECTED'],
    default: 'PENDING'
  },
  approvedMedicineId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Medicine',
    default: null
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  rejectionReason: { type: String, trim: true, default: '' }
}, {
  timestamps: true
});

medicineCatalogRequestSchema.index({ wholesalerId: 1, status: 1 });
medicineCatalogRequestSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('MedicineCatalogRequest', medicineCatalogRequestSchema);

