const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  type: {
    type: String,
    required: true,
    enum: ['medicine', 'non-medicine'],
    default: 'medicine',
  },
  description: {
    type: String,
    trim: true,
    default: '',
  },
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
});

categorySchema.index({ name: 1, type: 1 }, { unique: true });
categorySchema.index({ type: 1, isActive: 1 });

module.exports = mongoose.model('Category', categorySchema);

