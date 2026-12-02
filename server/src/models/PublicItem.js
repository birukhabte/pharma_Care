const mongoose = require('mongoose');

const publicItemSchema = new mongoose.Schema(
  {
    section: {
      type: String,
      required: true,
      enum: ['category', 'deal', 'recent'],
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    image: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      default: 0,
    },
    originalPrice: {
      type: Number,
    },
    discount: {
      type: String,
      default: '',
      trim: true,
    },
    quantity: {
      type: String,
      default: '',
      trim: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

publicItemSchema.index({ section: 1, isActive: 1, sortOrder: 1 });

module.exports = mongoose.model('PublicItem', publicItemSchema);

