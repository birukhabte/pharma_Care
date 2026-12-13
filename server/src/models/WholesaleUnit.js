const mongoose = require('mongoose');

const wholesaleUnitSchema = new mongoose.Schema({
  wholesalerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Wholesaler',
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  defaultConversionFactor: {
    type: Number,
    default: 1,
    min: 1
  },
  isBaseUnit: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

wholesaleUnitSchema.index({ wholesalerId: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('WholesaleUnit', wholesaleUnitSchema);

