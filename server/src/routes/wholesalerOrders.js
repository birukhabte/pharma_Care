const express = require('express');
const { body, validationResult } = require('express-validator');
const WholesaleOrder = require('../models/WholesaleOrder');
const WholesaleBatch = require('../models/WholesaleBatch');
const WholesaleProduct = require('../models/WholesaleProduct');
const WholesaleStockMovement = require('../models/WholesaleStockMovement');
const Notification = require('../models/Notification');
const authMiddleware = require('../middleware/auth');
const { checkPermission, requireWholesaler } = require('../middleware/rbac');
const withTransaction = require('../utils/withTransaction');

const router = express.Router();

router.use(authMiddleware, requireWholesaler({ requireApproved: true }));

const VALID_TRANSITIONS = {
  PENDING: ['CONFIRMED', 'REJECTED', 'CANCELLED'],
  CONFIRMED: ['PROCESSING', 'PACKED', 'CANCELLED'],
  PROCESSING: ['PACKED', 'DISPATCHED', 'CANCELLED'],
  PACKED: ['DISPATCHED', 'CANCELLED'],
  DISPATCHED: ['DELIVERED', 'RETURN_REQUESTED'],
  DELIVERED: ['COMPLETED', 'RETURN_REQUESTED'],
  COMPLETED: ['RETURN_REQUESTED'],
  RETURN_REQUESTED: ['RETURNED', 'COMPLETED'],
  CANCELLED: [],
  REJECTED: [],
  RETURNED: []
};

// List wholesaler orders
router.get('/', checkPermission('wholesaler_orders', 'read'), async (req, res) => {
  try {
    const { status, search, page = 1, limit = 25 } = req.query;
    const filter = { wholesalerId: req.wholesaler._id };
    if (status && status !== 'ALL') filter.status = status;
    if (search) {
      const rx = new RegExp(search, 'i');
      filter.$or = [{ orderNumber: rx }, { pharmacyName: rx }];
    }

    const skip = (Math.max(1, Number(page)) - 1) * Number(limit);
    const [orders, total] = await Promise.all([
      WholesaleOrder.find(filter)
        .populate('wholesaleCustomerId', 'pharmacyName phone email creditLimit outstandingBalance')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      WholesaleOrder.countDocuments(filter)
    ]);
    res.json({
      orders,
      pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / Number(limit)) }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// Get single order detail
router.get('/:id', checkPermission('wholesaler_orders', 'read'), async (req, res) => {
  try {
    const order = await WholesaleOrder.findOne({
      _id: req.params.id,
      wholesalerId: req.wholesaler._id
    })
      .populate('wholesaleCustomerId')
      .lean();
    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.json({ order });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch order' });
  }
});

// Transition order status (accept, reject, process, pack, dispatch, deliver, complete, cancel)
router.patch(
  '/:id/status',
  checkPermission('wholesaler_orders', 'update'),
  [body('status').notEmpty().withMessage('Target status is required')],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0]?.msg || 'Validation failed' });
      }

      const { status: targetStatus, reason, note } = req.body;
      if (targetStatus === 'REJECTED' && !reason) {
        return res.status(400).json({ error: 'Rejection reason is required' });
      }

      const updatedOrder = await withTransaction(async (session) => {
        const opts = session ? { session } : {};
        const order = await WholesaleOrder.findOne({
          _id: req.params.id,
          wholesalerId: req.wholesaler._id
        }).session(session || null);
        if (!order) throw new Error('Order not found');

        const allowedNext = VALID_TRANSITIONS[order.status] || [];
        if (!allowedNext.includes(targetStatus)) {
          throw new Error(`Invalid status transition from ${order.status} to ${targetStatus}`);
        }

        // Release reserved stock on REJECTED or CANCELLED
        if (['REJECTED', 'CANCELLED'].includes(targetStatus)) {
          for (const item of order.items) {
            for (const alloc of item.batchAllocations || []) {
              await WholesaleBatch.updateOne(
                { _id: alloc.wholesaleBatchId, reservedQty: { $gte: alloc.quantity } },
                { $inc: { reservedQty: -alloc.quantity, availableQty: alloc.quantity } },
                opts
              );
            }
            const prod = await WholesaleProduct.findByIdAndUpdate(
              item.wholesaleProductId,
              { $inc: { reservedQty: -item.quantity, availableQty: item.quantity } },
              { new: true, ...opts }
            );
            if (prod && item.batchAllocations?.[0]) {
              await WholesaleStockMovement.create([{
                wholesalerId: req.wholesaler._id,
                warehouseId: item.batchAllocations[0].warehouseId,
                wholesaleBatchId: item.batchAllocations[0].wholesaleBatchId,
                wholesaleProductId: item.wholesaleProductId,
                type: 'sale_release',
                quantity: item.quantity,
                previousQty: prod.availableQty - item.quantity,
                newQty: prod.availableQty,
                reason: `Order ${order.orderNumber} ${targetStatus}`,
                referenceType: 'wholesale_order',
                referenceId: order._id,
                referenceNumber: order.orderNumber,
                performedBy: req.user.id
              }], opts);
            }
          }
          if (targetStatus === 'REJECTED') order.rejectionReason = reason;
          if (targetStatus === 'CANCELLED') order.cancellationReason = reason || 'Cancelled by wholesaler';
        }

        // Consume reserved stock on DISPATCHED
        if (targetStatus === 'DISPATCHED') {
          for (const item of order.items) {
            for (const alloc of item.batchAllocations || []) {
              await WholesaleBatch.updateOne(
                { _id: alloc.wholesaleBatchId, reservedQty: { $gte: alloc.quantity } },
                { $inc: { reservedQty: -alloc.quantity } },
                opts
              );
            }
            const prod = await WholesaleProduct.findByIdAndUpdate(
              item.wholesaleProductId,
              { $inc: { reservedQty: -item.quantity } },
              { new: true, ...opts }
            );
            if (prod && item.batchAllocations?.[0]) {
              await WholesaleStockMovement.create([{
                wholesalerId: req.wholesaler._id,
                warehouseId: item.batchAllocations[0].warehouseId,
                wholesaleBatchId: item.batchAllocations[0].wholesaleBatchId,
                wholesaleProductId: item.wholesaleProductId,
                type: 'sale_dispatch',
                quantity: -item.quantity,
                previousQty: prod.availableQty,
                newQty: prod.availableQty,
                reason: `Dispatched order ${order.orderNumber}`,
                referenceType: 'wholesale_order',
                referenceId: order._id,
                referenceNumber: order.orderNumber,
                performedBy: req.user.id
              }], opts);
            }
          }
        }

        order.status = targetStatus;
        order.history.push({
          status: targetStatus,
          action: `STATUS_${targetStatus}`,
          note: reason || note || '',
          performedBy: req.user.id,
          performedByName: req.user.fullName
        });
        await order.save(opts);
        return order;
      });

      await Notification.create({
        userId: updatedOrder.pharmacyUserId,
        type: targetStatus === 'REJECTED' || targetStatus === 'CANCELLED' ? 'alert' : 'info',
        category: 'sales',
        title: `Order ${updatedOrder.orderNumber}: ${targetStatus}`,
        message: `Your wholesale order ${updatedOrder.orderNumber} is now ${targetStatus}.${reason ? ` Reason: ${reason}` : ''}`,
        link: '/marketplace/orders',
        priority: 'high'
      });

      res.json({ order: updatedOrder });
    } catch (error) {
      res.status(400).json({ error: error.message || 'Failed to update order status' });
    }
  }
);

// Propose quantity modification (requires pharmacy customer approval)
router.post(
  '/:id/quantity-proposal',
  checkPermission('wholesaler_orders', 'update'),
  [
    body('itemIndex').isInt({ min: 0 }),
    body('proposedQty').isInt({ min: 1 }),
    body('reason').trim().notEmpty()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: 'Valid itemIndex, proposedQty, and reason are required' });
      }
      const order = await WholesaleOrder.findOne({
        _id: req.params.id,
        wholesalerId: req.wholesaler._id
      });
      if (!order) return res.status(404).json({ error: 'Order not found' });
      if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
        return res.status(400).json({ error: 'Quantity proposals are only allowed on PENDING or CONFIRMED orders' });
      }
      const item = order.items[Number(req.body.itemIndex)];
      if (!item) return res.status(404).json({ error: 'Order item not found' });

      item.pendingQuantityProposal = {
        proposedQty: Number(req.body.proposedQty),
        reason: req.body.reason.trim(),
        proposedBy: req.user.id,
        proposedAt: new Date(),
        status: 'PENDING'
      };
      order.history.push({
        status: order.status,
        action: 'QUANTITY_PROPOSAL_SENT',
        note: `Proposed ${item.medicineName} qty -> ${req.body.proposedQty}: ${req.body.reason}`,
        performedBy: req.user.id,
        performedByName: req.user.fullName
      });
      await order.save();

      await Notification.create({
        userId: order.pharmacyUserId,
        type: 'warning',
        category: 'sales',
        title: `Quantity Change Proposed on ${order.orderNumber}`,
        message: `${req.wholesaler.businessName} proposed changing ${item.medicineName} to ${req.body.proposedQty} units. Please approve or reject.`,
        link: '/marketplace/orders',
        priority: 'high'
      });

      res.json({ order });
    } catch (error) {
      res.status(500).json({ error: 'Failed to propose quantity change' });
    }
  }
);

module.exports = router;

