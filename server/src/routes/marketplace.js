const express = require('express');
const { body, validationResult } = require('express-validator');
const Wholesaler = require('../models/Wholesaler');
const WholesaleProduct = require('../models/WholesaleProduct');
const WholesaleBatch = require('../models/WholesaleBatch');
const WholesaleCustomer = require('../models/WholesaleCustomer');
const WholesaleOrder = require('../models/WholesaleOrder');
const WholesaleStockMovement = require('../models/WholesaleStockMovement');
const WholesaleInvoice = require('../models/WholesaleInvoice');
const WholesalePayment = require('../models/WholesalePayment');
const WholesaleReturn = require('../models/WholesaleReturn');
const Notification = require('../models/Notification');
const authMiddleware = require('../middleware/auth');
const { requireAccountType } = require('../middleware/rbac');
const { calculateWholesaleUnitPrice } = require('../utils/wholesalePricing');
const withTransaction = require('../utils/withTransaction');

const router = express.Router();

// Pharmacy-side Marketplace routes (PHARMACY or PLATFORM_ADMIN/admin)
router.use(authMiddleware, requireAccountType('PHARMACY', 'PLATFORM_ADMIN'));

// Browse approved wholesalers
router.get('/wholesalers', async (req, res) => {
  try {
    const { search, region, city } = req.query;
    const filter = { status: 'APPROVED' };
    if (region) filter.region = new RegExp(region, 'i');
    if (city) filter.city = new RegExp(city, 'i');
    if (search) filter.businessName = new RegExp(search, 'i');

    const wholesalers = await Wholesaler.find(filter)
      .select('businessName region city address businessPhone businessEmail contactPerson logo approvedAt')
      .sort({ businessName: 1 })
      .lean();
    res.json({ wholesalers });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load approved wholesalers' });
  }
});

// Search active wholesale products across approved wholesalers (never exposing private inventory/customer data)
router.get('/medicines', async (req, res) => {
  try {
    const { search, category, wholesalerId } = req.query;
    const approvedWholesalers = await Wholesaler.find({ status: 'APPROVED' })
      .select('_id businessName region city')
      .lean();
    const approvedMap = Object.fromEntries(approvedWholesalers.map((w) => [String(w._id), w]));
    const approvedIds = wholesalerId
      ? approvedWholesalers.filter((w) => String(w._id) === String(wholesalerId)).map((w) => w._id)
      : approvedWholesalers.map((w) => w._id);

    let products = await WholesaleProduct.find({
      wholesalerId: { $in: approvedIds },
      status: 'active',
      availableQty: { $gt: 0 }
    })
      .populate('medicineId', 'name genericName category manufacturer dosageForm strength schedule')
      .lean();

    if (search) {
      const s = search.toLowerCase();
      products = products.filter(
        (p) =>
          p.medicineId?.name?.toLowerCase().includes(s) ||
          p.medicineId?.genericName?.toLowerCase().includes(s) ||
          p.brandName?.toLowerCase().includes(s)
      );
    }
    if (category) {
      products = products.filter((p) => p.medicineId?.category === category);
    }

    const enriched = products.map((p) => ({
      _id: p._id,
      wholesalerId: p.wholesalerId,
      wholesalerName: approvedMap[String(p.wholesalerId)]?.businessName || 'Wholesaler',
      wholesalerCity: approvedMap[String(p.wholesalerId)]?.city || '',
      wholesalerRegion: approvedMap[String(p.wholesalerId)]?.region || '',
      medicine: p.medicineId,
      sku: p.sku,
      brandName: p.brandName,
      unitOfMeasurement: p.unitOfMeasurement,
      wholesalePrice: p.wholesalePrice,
      moq: p.moq,
      availableQty: p.availableQty,
      prescriptionRequired: p.prescriptionRequired
    }));

    res.json({ products: enriched });
  } catch (error) {
    res.status(500).json({ error: 'Failed to search wholesale marketplace' });
  }
});

// Compare prices & availability for a single medicine across all approved wholesalers
router.get('/medicines/:medicineId/compare', async (req, res) => {
  try {
    const approvedWholesalers = await Wholesaler.find({ status: 'APPROVED' })
      .select('_id businessName region city')
      .lean();
    const approvedMap = Object.fromEntries(approvedWholesalers.map((w) => [String(w._id), w]));

    const offers = await WholesaleProduct.find({
      medicineId: req.params.medicineId,
      wholesalerId: { $in: approvedWholesalers.map((w) => w._id) },
      status: 'active',
      availableQty: { $gt: 0 }
    })
      .populate('medicineId', 'name genericName category manufacturer dosageForm strength schedule')
      .lean();

    const now = new Date();
    const results = await Promise.all(
      offers.map(async (offer) => {
        const earliestBatch = await WholesaleBatch.findOne({
          wholesaleProductId: offer._id,
          wholesalerId: offer.wholesalerId,
          status: { $in: ['active', 'expiring_soon'] },
          availableQty: { $gt: 0 },
          expiryDate: { $gt: now }
        })
          .sort({ expiryDate: 1 })
          .select('expiryDate')
          .lean();

        const w = approvedMap[String(offer.wholesalerId)];
        return {
          wholesaleProductId: offer._id,
          wholesalerId: offer.wholesalerId,
          wholesalerName: w?.businessName || 'Wholesaler',
          city: w?.city || '',
          region: w?.region || '',
          unitPrice: offer.wholesalePrice,
          moq: offer.moq,
          availableQty: offer.availableQty,
          earliestExpiry: earliestBatch?.expiryDate || null,
          deliveryAvailable: true
        };
      })
    );

    results.sort((a, b) => a.unitPrice - b.unitPrice);
    res.json({ medicine: offers[0]?.medicineId || null, offers: results });
  } catch (error) {
    res.status(500).json({ error: 'Failed to compare medicine offers' });
  }
});

// Place bulk wholesale order (transactional + FEFO batch reservation)
router.post(
  '/orders',
  [
    body('wholesalerId').notEmpty().withMessage('wholesalerId is required'),
    body('items').isArray({ min: 1 }).withMessage('At least one order item is required')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0]?.msg || 'Validation failed' });
      }

      const { wholesalerId, items, deliveryAddress, notes } = req.body;
      const wholesaler = await Wholesaler.findById(wholesalerId).lean();
      if (!wholesaler || wholesaler.status !== 'APPROVED') {
        return res.status(400).json({ error: 'Orders can only be placed with an APPROVED wholesaler' });
      }

      const order = await withTransaction(async (session) => {
        const opts = session ? { session } : {};
        let customer = await WholesaleCustomer.findOne({
          wholesalerId: wholesaler._id,
          pharmacyUserId: req.user.id
        }).session(session || null);

        if (!customer) {
          const [createdCustomer] = await WholesaleCustomer.create([{
            wholesalerId: wholesaler._id,
            pharmacyUserId: req.user.id,
            pharmacyName: req.user.pharmacyName || req.user.fullName,
            contactPerson: req.user.fullName,
            phone: 'N/A',
            email: req.user.email,
            address: deliveryAddress || '',
            status: wholesaler.settings?.autoApproveCustomers ? 'approved' : 'approved'
          }], opts);
          customer = createdCustomer;
        } else if (customer.status === 'blocked' || customer.status === 'rejected') {
          throw new Error(`Your pharmacy account is ${customer.status} by this wholesaler`);
        }

        const now = new Date();
        const taxRate = wholesaler.settings?.defaultTaxRate ?? 15;
        const deliveryFee = wholesaler.settings?.defaultDeliveryFee ?? 0;

        let subtotal = 0;
        let discountTotal = 0;
        let taxTotal = 0;
        const orderItems = [];

        for (const reqItem of items) {
          const qty = Number(reqItem.quantity);
          if (!qty || qty < 1) throw new Error('Invalid item quantity');

          const product = await WholesaleProduct.findOne({
            _id: reqItem.wholesaleProductId,
            wholesalerId: wholesaler._id,
            status: 'active'
          })
            .populate('medicineId', 'name')
            .session(session || null);
          if (!product) throw new Error('Wholesale product not found or inactive');
          if (qty < product.moq) {
            throw new Error(`Minimum order quantity for ${product.medicineId?.name || product.sku} is ${product.moq}`);
          }

          // Atomic reservation on product
          const reservedProd = await WholesaleProduct.findOneAndUpdate(
            { _id: product._id, availableQty: { $gte: qty } },
            { $inc: { availableQty: -qty, reservedQty: qty } },
            { new: true, ...opts }
          );
          if (!reservedProd) {
            throw new Error(`Insufficient stock for ${product.medicineId?.name || product.sku}`);
          }

          // FEFO allocation from non-expired, non-quarantined batches
          const candidateBatches = await WholesaleBatch.find({
            wholesalerId: wholesaler._id,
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
            throw new Error(
              `Insufficient non-expired batch stock for ${product.medicineId?.name || product.sku}`
            );
          }

          const { unitPrice, basePrice } = await calculateWholesaleUnitPrice({
            wholesalerId: wholesaler._id,
            wholesaleProduct: product,
            quantity: qty,
            wholesaleCustomerId: customer._id,
            now
          });

          const lineBase = basePrice * qty;
          const lineNet = unitPrice * qty;
          const itemDiscount = Math.max(0, Number((lineBase - lineNet).toFixed(2)));
          const itemTax = Number(((lineNet * taxRate) / 100).toFixed(2));
          const lineTotal = Number((lineNet + itemTax).toFixed(2));

          subtotal += lineNet;
          discountTotal += itemDiscount;
          taxTotal += itemTax;

          orderItems.push({
            wholesaleProductId: product._id,
            medicineId: product.medicineId._id,
            medicineName: product.medicineId?.name || product.sku,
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
          wholesalerId: wholesaler._id,
          pharmacyUserId: req.user.id,
          wholesaleCustomerId: customer._id,
          pharmacyName: customer.pharmacyName,
          orderNumber,
          items: orderItems,
          subtotal: Number(subtotal.toFixed(2)),
          discountTotal: Number(discountTotal.toFixed(2)),
          taxTotal: Number(taxTotal.toFixed(2)),
          deliveryFee,
          totalAmount,
          status: 'PENDING',
          deliveryAddress: deliveryAddress || customer.address || '',
          notes: notes || '',
          history: [{
            status: 'PENDING',
            action: 'ORDER_CREATED',
            note: 'Bulk order placed via Pharmacy Marketplace',
            performedBy: req.user.id,
            performedByName: req.user.fullName
          }]
        }], opts);

        for (const oi of orderItems) {
          if (oi.batchAllocations[0]) {
            await WholesaleStockMovement.create([{
              wholesalerId: wholesaler._id,
              warehouseId: oi.batchAllocations[0].warehouseId,
              wholesaleBatchId: oi.batchAllocations[0].wholesaleBatchId,
              wholesaleProductId: oi.wholesaleProductId,
              type: 'sale_reserve',
              quantity: -oi.quantity,
              previousQty: 0,
              newQty: 0,
              reason: `Reserved for order ${orderNumber}`,
              referenceType: 'wholesale_order',
              referenceId: createdOrder._id,
              referenceNumber: orderNumber,
              performedBy: req.user.id
            }], opts);
          }
        }

        return createdOrder;
      });

      await Notification.create({
        userId: wholesaler.ownerUserId,
        type: 'info',
        category: 'sales',
        title: `New Wholesale Order ${order.orderNumber}`,
        message: `${order.pharmacyName} placed an order totaling ${order.totalAmount} ETB.`,
        link: '/wholesaler/orders',
        priority: 'high'
      });

      res.status(201).json({ order });
    } catch (error) {
      res.status(400).json({ error: error.message || 'Failed to place wholesale order' });
    }
  }
);

// Pharmacy's own wholesale orders
router.get('/orders', async (req, res) => {
  try {
    const orders = await WholesaleOrder.find({ pharmacyUserId: req.user.id })
      .populate('wholesalerId', 'businessName businessPhone city region')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ orders });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load your wholesale orders' });
  }
});

// Pharmacy approves or rejects a quantity change proposal
router.patch('/orders/:id/approve-quantity', async (req, res) => {
  try {
    const { itemIndex, approve } = req.body;
    const order = await WholesaleOrder.findOne({ _id: req.params.id, pharmacyUserId: req.user.id });
    if (!order) return res.status(404).json({ error: 'Order not found' });

    const item = order.items[Number(itemIndex)];
    if (!item || item.pendingQuantityProposal?.status !== 'PENDING') {
      return res.status(400).json({ error: 'No pending quantity proposal for this item' });
    }

    if (approve) {
      const oldQty = item.quantity;
      const newQty = item.pendingQuantityProposal.proposedQty;
      const diff = newQty - oldQty;
      if (diff !== 0) {
        await WholesaleProduct.findByIdAndUpdate(item.wholesaleProductId, {
          $inc: { availableQty: -diff, reservedQty: diff }
        });
      }
      item.quantity = newQty;
      item.lineTotal = Number(((item.unitPrice * newQty) + item.taxAmount).toFixed(2));
      item.pendingQuantityProposal.status = 'APPROVED';
      order.subtotal = order.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
      order.totalAmount = Number((order.subtotal + order.taxTotal + order.deliveryFee).toFixed(2));
    } else {
      item.pendingQuantityProposal.status = 'REJECTED';
    }

    order.history.push({
      status: order.status,
      action: approve ? 'QUANTITY_PROPOSAL_APPROVED' : 'QUANTITY_PROPOSAL_REJECTED',
      note: `${item.medicineName} proposal ${approve ? 'approved' : 'rejected'} by pharmacy`,
      performedBy: req.user.id,
      performedByName: req.user.fullName
    });
    await order.save();
    res.json({ order });
  } catch (error) {
    res.status(500).json({ error: 'Failed to process quantity proposal' });
  }
});

// Pharmacy requests a return on a delivered/completed order
router.post('/orders/:id/returns', async (req, res) => {
  try {
    const { items, notes } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Return items are required' });
    }
    const order = await WholesaleOrder.findOne({ _id: req.params.id, pharmacyUserId: req.user.id });
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (!['DELIVERED', 'COMPLETED', 'DISPATCHED'].includes(order.status)) {
      return res.status(400).json({ error: 'Returns can only be requested on dispatched/delivered/completed orders' });
    }

    const returnItems = items.map((ri) => {
      const oi = order.items.find((i) => String(i.wholesaleProductId) === String(ri.wholesaleProductId));
      return {
        wholesaleProductId: ri.wholesaleProductId,
        medicineName: oi?.medicineName || ri.medicineName || 'Medicine',
        batchNumber: ri.batchNumber || oi?.batchAllocations?.[0]?.batchNumber || '',
        requestedQty: Number(ri.quantity || 1),
        unitPrice: oi?.unitPrice || 0,
        reason: ri.reason || 'damaged'
      };
    });

    const ret = await WholesaleReturn.create({
      wholesalerId: order.wholesalerId,
      wholesaleOrderId: order._id,
      pharmacyUserId: req.user.id,
      wholesaleCustomerId: order.wholesaleCustomerId,
      returnNumber: `WRET-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      items: returnItems,
      notes: notes || ''
    });

    order.status = 'RETURN_REQUESTED';
    order.history.push({
      status: 'RETURN_REQUESTED',
      action: 'RETURN_REQUESTED',
      note: `Return ${ret.returnNumber} requested by pharmacy`,
      performedBy: req.user.id,
      performedByName: req.user.fullName
    });
    await order.save();

    res.status(201).json({ returnRequest: ret });
  } catch (error) {
    res.status(500).json({ error: 'Failed to submit return request' });
  }
});

// Pharmacy views its wholesale invoices
router.get('/invoices', async (req, res) => {
  try {
    const orders = await WholesaleOrder.find({ pharmacyUserId: req.user.id }).select('_id').lean();
    const orderIds = orders.map((o) => o._id);
    const invoices = await WholesaleInvoice.find({ wholesaleOrderId: { $in: orderIds } })
      .populate('wholesalerId', 'businessName')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ invoices });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load invoices' });
  }
});

// Pharmacy submits a payment (enters PENDING_VERIFICATION until backend/wholesaler verifies)
router.post('/payments', async (req, res) => {
  try {
    const { invoiceId, amount, paymentMethod = 'mobile', gatewayReference, notes } = req.body;
    const invoice = await WholesaleInvoice.findById(invoiceId).lean();
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });
    const order = await WholesaleOrder.findOne({ _id: invoice.wholesaleOrderId, pharmacyUserId: req.user.id }).lean();
    if (!order) return res.status(403).json({ error: 'Forbidden' });

    const payment = await WholesalePayment.create({
      wholesalerId: invoice.wholesalerId,
      paymentReference: `WPAY-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      direction: 'INBOUND',
      invoiceId: invoice._id,
      wholesaleOrderId: order._id,
      amount: Number(amount),
      paymentMethod,
      gatewayReference: gatewayReference || '',
      status: 'PENDING_VERIFICATION',
      recordedBy: req.user.id,
      notes: notes || ''
    });
    res.status(201).json({ payment });
  } catch (error) {
    res.status(500).json({ error: 'Failed to submit payment' });
  }
});

module.exports = router;
