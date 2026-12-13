const express = require('express');
const { body, validationResult } = require('express-validator');
const WholesaleOrder = require('../models/WholesaleOrder');
const WholesaleBatch = require('../models/WholesaleBatch');
const WholesaleProduct = require('../models/WholesaleProduct');
const WholesaleCustomer = require('../models/WholesaleCustomer');
const WholesaleStockMovement = require('../models/WholesaleStockMovement');
const Notification = require('../models/Notification');
const authMiddleware = require('../middleware/auth');
const { checkPermission, requireWholesaler } = require('../middleware/rbac');
const { calculateWholesaleUnitPrice } = require('../utils/wholesalePricing');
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

// Register manual wholesale order (phone/walk-in/direct pharmacy order)
router.post(
  '/',
  checkPermission('wholesaler_orders', 'create'),
  [body('items').isArray({ min: 1 }).withMessage('At least one order item is required')],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0]?.msg || 'Validation failed' });
      }

      const {
        wholesaleCustomerId,
        pharmacyName,
        phone,
        items,
        deliveryAddress,
        notes,
        initialStatus = 'CONFIRMED'
      } = req.body;

      if (!['PENDING', 'CONFIRMED'].includes(initialStatus)) {
        return res.status(400).json({ error: 'initialStatus must be PENDING or CONFIRMED' });
      }

      const order = await withTransaction(async (session) => {
        const opts = session ? { session } : {};
        let customer = null;
        if (wholesaleCustomerId) {
          customer = await WholesaleCustomer.findOne({
            _id: wholesaleCustomerId,
            wholesalerId: req.wholesaler._id
          }).session(session || null);
          if (!customer) throw new Error('Selected pharmacy customer not found');
          if (customer.status === 'blocked' || customer.status === 'rejected') {
            throw new Error(`Customer is ${customer.status}`);
          }
        } else {
          if (!pharmacyName || !phone) {
            throw new Error('Select a pharmacy customer or enter pharmacy name and phone');
          }
          const [createdCustomer] = await WholesaleCustomer.create([{
            wholesalerId: req.wholesaler._id,
            pharmacyName: String(pharmacyName).trim(),
            contactPerson: String(pharmacyName).trim(),
            phone: String(phone).trim(),
            address: deliveryAddress || '',
            status: 'approved'
          }], opts);
          customer = createdCustomer;
        }

        const now = new Date();
        const taxRate = req.wholesaler.settings?.defaultTaxRate ?? 15;
        const deliveryFee = req.wholesaler.settings?.defaultDeliveryFee ?? 0;

        let subtotal = 0;
        let discountTotal = 0;
        let taxTotal = 0;
        const orderItems = [];

        for (const reqItem of items) {
          const qty = Number(reqItem.quantity);
          if (!qty || qty < 1) throw new Error('Invalid item quantity');

          const product = await WholesaleProduct.findOne({
            _id: reqItem.wholesaleProductId,
            wholesalerId: req.wholesaler._id,
            status: 'active'
          })
            .populate('medicineId', 'name')
            .session(session || null);
          if (!product) throw new Error('Wholesale product not found or inactive');
          if (qty < product.moq) {
            throw new Error(`Minimum order quantity for ${product.medicineId?.name || product.sku} is ${product.moq}`);
          }

          const reservedProd = await WholesaleProduct.findOneAndUpdate(
            { _id: product._id, availableQty: { $gte: qty } },
            { $inc: { availableQty: -qty, reservedQty: qty } },
            { new: true, ...opts }
          );
          if (!reservedProd) {
            throw new Error(`Insufficient stock for ${product.medicineId?.name || product.sku}`);
          }

          const candidateBatches = await WholesaleBatch.find({
            wholesalerId: req.wholesaler._id,
            wholesaleProductId: product._id,
            status: { $in: ['active', 'expiring_soon'] },
            availableQty: { $gt: 0 },
            expiryDate: { $gt: now }
          })
            .sort({ expiryDate: 1 })
            .session(session || null);

          let remainingToAllocate = qty;
          const batchAllocations = [];
          for (const batch of candidateBatches) {
            if (remainingToAllocate <= 0) break;
            const take = Math.min(batch.availableQty, remainingToAllocate);
            const updatedBatch = await WholesaleBatch.findOneAndUpdate(
              { _id: batch._id, availableQty: { $gte: take } },
              { $inc: { availableQty: -take, reservedQty: take } },
              { new: true, ...opts }
            );
            if (!updatedBatch) continue;
            batchAllocations.push({
              wholesaleBatchId: batch._id,
              warehouseId: batch.warehouseId,
              batchNumber: batch.batchNumber,
              quantity: take,
              expiryDate: batch.expiryDate
            });
            remainingToAllocate -= take;
          }

          if (remainingToAllocate > 0) {
            throw new Error(`Insufficient non-expired batch stock for ${product.medicineId?.name || product.sku}`);
          }

          const { unitPrice, basePrice } = await calculateWholesaleUnitPrice({
            wholesalerId: req.wholesaler._id,
            wholesaleProduct: product,
            quantity: qty,
            wholesaleCustomerId: customer._id,
            customerGroup: customer.region || null,
            now
          });

          const lineBase = basePrice * qty;
          const lineNet = unitPrice * qty;
          const itemDiscount = Math.max(0, Number((lineBase - lineNet).toFixed(2)));
          const itemTax = product.vatExempt ? 0 : Number(((lineNet * taxRate) / 100).toFixed(2));
          const lineTotal = Number((lineNet + itemTax).toFixed(2));

          subtotal += lineNet;
          discountTotal += itemDiscount;
          taxTotal += itemTax;

          orderItems.push({
            wholesaleProductId: product._id,
            medicineId: product.medicineId._id,
            medicineName: product.brandName || product.medicineId?.name || product.sku,
            sku: product.sku,
            quantity: qty,
            basePrice,
            unitPrice,
            discountAmount: itemDiscount,
            taxAmount: itemTax,
            lineTotal,
            batchAllocations
          });
        }

        const totalAmount = Number((subtotal + taxTotal + deliveryFee).toFixed(2));
        const orderNumber = `WO-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

        const [createdOrder] = await WholesaleOrder.create([{
          wholesalerId: req.wholesaler._id,
          pharmacyUserId: customer.pharmacyUserId || null,
          wholesaleCustomerId: customer._id,
          pharmacyName: customer.pharmacyName,
          orderNumber,
          items: orderItems,
          subtotal: Number(subtotal.toFixed(2)),
          discountTotal: Number(discountTotal.toFixed(2)),
          taxTotal: Number(taxTotal.toFixed(2)),
          deliveryFee,
          totalAmount,
          status: initialStatus,
          deliveryAddress: deliveryAddress || customer.address || '',
          notes: notes || '',
          history: [{
            status: initialStatus,
            action: 'MANUAL_ORDER_CREATED',
            note: 'Order registered manually by wholesaler',
            performedBy: req.user.id,
            performedByName: req.user.fullName
          }]
        }], opts);

        for (const oi of orderItems) {
          if (oi.batchAllocations[0]) {
            await WholesaleStockMovement.create([{
              wholesalerId: req.wholesaler._id,
              warehouseId: oi.batchAllocations[0].warehouseId,
              wholesaleBatchId: oi.batchAllocations[0].wholesaleBatchId,
              wholesaleProductId: oi.wholesaleProductId,
              type: 'sale_reserve',
              quantity: -oi.quantity,
              previousQty: 0,
              newQty: 0,
              reason: `Reserved for manual order ${orderNumber}`,
              referenceType: 'wholesale_order',
              referenceId: createdOrder._id,
              referenceNumber: orderNumber,
              performedBy: req.user.id
            }], opts);
          }
        }

        return createdOrder;
      });

      res.status(201).json({ order });
    } catch (error) {
      res.status(400).json({ error: error.message || 'Failed to register order' });
    }
  }
);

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

      if (updatedOrder.pharmacyUserId) {
        await Notification.create({
          userId: updatedOrder.pharmacyUserId,
          type: targetStatus === 'REJECTED' || targetStatus === 'CANCELLED' ? 'alert' : 'info',
          category: 'sales',
          title: `Order ${updatedOrder.orderNumber}: ${targetStatus}`,
          message: `Your wholesale order ${updatedOrder.orderNumber} is now ${targetStatus}.${reason ? ` Reason: ${reason}` : ''}`,
          link: '/marketplace/orders',
          priority: 'high'
        });
      }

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

