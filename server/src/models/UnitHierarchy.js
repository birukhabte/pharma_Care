const mongoose = require('mongoose');

const unitHierarchySchema = new mongoose.Schema({
  wholesalerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Wholesaler',
    default: null
  },
  medicineType: {
    type: String,
    required: true,
    trim: true
  },
  baseUnit: {
    type: String,
    required: true,
    trim: true
  },
  levels: [{
    name: { type: String, required: true, trim: true },
    conversionFactor: { type: Number, required: true, min: 1 }
  }],
  defaultSellingUnit: {
    type: String,
    trim: true,
    default: 'Box'
  }
}, {
  timestamps: true
});

unitHierarchySchema.index({ wholesalerId: 1, medicineType: 1 }, { unique: true });

module.exports = mongoose.model('UnitHierarchy', unitHierarchySchema);

