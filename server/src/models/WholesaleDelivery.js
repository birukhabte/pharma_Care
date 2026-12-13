const mongoose = require('mongoose');

const wholesaleDeliverySchema = new mongoose.Schema({
  wholesalerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Wholesaler', required: true },
  wholesaleOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'WholesaleOrder', required: true },
  deliveryNumber: { type: String, required: true, unique: true },
  driverName: { type: String, trim: true, default: '' },
  driverPhone: { type: String, trim: true, default: '' },
  vehicleInfo: { type: String, trim: true, default: '' },
  deliveryAddress: { type: String, required: true, trim: true },
  status: {
    type: String,
    enum: ['PENDING', 'ASSIGNED', 'DISPATCHED', 'IN_TRANSIT', 'DELIVERED', 'FAILED', 'RETURNED'],
    default: 'PENDING'
  },
  dispatchedAt: { type: Date, default: null },
  deliveredAt: { type: Date, default: null },
  proofOfDelivery: { type: String, default: '' },
  receiverName: { type: String, default: '' },
  failureReason: { type: String, default: '' },
  notes: { type: String, default: '' }
}, {
  timestamps: true
});

wholesaleDeliverySchema.index({ wholesalerId: 1, status: 1, createdAt: -1 });
wholesaleDeliverySchema.index({ wholesaleOrderId: 1 });

module.exports = mongoose.model('WholesaleDelivery', wholesaleDeliverySchema);

