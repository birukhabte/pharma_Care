const mongoose = require('mongoose');

const wholesalePricingRuleSchema = new mongoose.Schema({
  wholesalerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Wholesaler',
    required: true
  },
  wholesaleProductId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WholesaleProduct',
    required: true
  },
  ruleType: {
    type: String,
    enum: ['bulk_tier', 'customer_specific', 'promotional'],
    required: true
  },
  wholesaleCustomerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WholesaleCustomer',
    default: null
  },
  customerGroup: {
    type: String,
    trim: true,
    default: ''
  },
  label: {
    type: String,
    trim: true,
    default: ''
  },
  minQty: {
    type: Number,
    default: 1,
    min: 1
  },
  maxQty: {
    type: Number,
    default: null
  },
  unitPrice: {
    type: Number,
    min: 0,
    default: null
  },
  discountPercent: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  discountAmount: {
    type: Number,
    min: 0,
    default: 0
  },
  validFrom: {
    type: Date,
    default: null
  },
  validTo: {
    type: Date,
    default: null
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

wholesalePricingRuleSchema.index({ wholesalerId: 1, wholesaleProductId: 1, isActive: 1 });
wholesalePricingRuleSchema.index({ wholesaleCustomerId: 1 });

module.exports = mongoose.model('WholesalePricingRule', wholesalePricingRuleSchema);

