const mongoose = require('mongoose');

const wholesaleCategorySchema = new mongoose.Schema({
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
  description: {
    type: String,
    trim: true,
    default: ''
  },
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active'
  }
}, {
  timestamps: true
});

wholesaleCategorySchema.index({ wholesalerId: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('WholesaleCategory', wholesaleCategorySchema);

