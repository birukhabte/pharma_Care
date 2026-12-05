const mongoose = require('mongoose');

const cashShiftSchema = new mongoose.Schema({
  cashierId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  cashierName: {
    type: String,
    required: true
  },
  openedAt: {
    type: Date,
    required: true,
    default: Date.now
  },
  closedAt: {
    type: Date
  },
  openingBalance: {
    type: Number,
    required: true,
    min: 0
  },
  expectedCash: {
    type: Number,
    default: 0
  },
  closingBalance: {
    type: Number
  },
  variance: {
    type: Number,
    default: 0
  },
  notes: {
    type: String,
    trim: true,
    default: ''
  },
  status: {
    type: String,
    enum: ['open', 'closed'],
    default: 'open'
  }
}, {
  timestamps: true
});

cashShiftSchema.index({ cashierId: 1, status: 1 });
cashShiftSchema.index({ openedAt: -1 });

module.exports = mongoose.model('CashShift', cashShiftSchema);

