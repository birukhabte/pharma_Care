const express = require('express');
const { body, validationResult } = require('express-validator');
const WholesaleSupplier = require('../models/WholesaleSupplier');
const WholesalePurchaseOrder = require('../models/WholesalePurchaseOrder');
const WholesaleProduct = require('../models/WholesaleProduct');
const WholesaleBatch = require('../models/WholesaleBatch');
const WholesaleStockMovement = require('../models/WholesaleStockMovement');
const WholesaleDelivery = require('../models/WholesaleDelivery');
const WholesaleOrder = require('../models/WholesaleOrder');
const WholesaleInvoice = require('../models/WholesaleInvoice');
const WholesalePayment = require('../models/WholesalePayment');
const WholesaleCreditNote = require('../models/WholesaleCreditNote');
const WholesaleCustomer = require('../models/WholesaleCustomer');
const WholesaleReturn = require('../models/WholesaleReturn');
const Notification = require('../models/Notification');
const authMiddleware = require('../middleware/auth');
const { checkPermission, requireWholesaler } = require('../middleware/rbac');
const withTransaction = require('../utils/withTransaction');

const router = express.Router();

router.use(authMiddleware, requireWholesaler({ requireApproved: true }));

// ================= SUPPLIERS =================
router.get('/suppliers', checkPermission('wholesaler_suppliers', 'read'), async (req, res) => {
  try {
    const suppliers = await WholesaleSupplier.find({ wholesalerId: req.wholesaler._id })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ suppliers });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load suppliers' });
  }
});

router.post(
  '/suppliers',
  checkPermission('wholesaler_suppliers', 'create'),
  [
    body('name').trim().notEmpty(),
    body('contactPerson').trim().notEmpty(),
    body('phone').trim().notEmpty()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ error: 'Name, contactPerson, and phone are required' });
      const supplier = await WholesaleSupplier.create({
        wholesalerId: req.wholesaler._id,
        ...req.body
      });
      res.status(201).json({ supplier });
    } catch (error) {
      res.status(500).json({ error: 'Failed to create supplier' });
    }
  }
);

router.put('/suppliers/:id', checkPermission('wholesaler_suppliers', 'update'), async (req, res) => {
  try {
    const supplier = await WholesaleSupplier.findOneAndUpdate(
      { _id: req.params.id, wholesalerId: req.wholesaler._id },
      { $set: req.body },
      { new: true }
    );
    if (!supplier) return res.status(404).json({ error: 'Supplier not found' });
    res.json({ supplier });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update supplier' });
  }
});

// ================= PURCHASE ORDERS =================
router.get('/purchase-orders', checkPermission('wholesaler_purchases', 'read'), async (req, res) => {
  try {
    const pos = await WholesalePurchaseOrder.find({ wholesalerId: req.wholesaler._id })
      .populate('supplierId', 'name contactPerson phone')
      .populate('warehouseId', 'name code')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ purchaseOrders: pos });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load purchase orders' });
  }
});

router.post(
  '/purchase-orders',
  checkPermission('wholesaler_purchases', 'create'),
  [
    body('supplierId').notEmpty(),
    body('warehouseId').notEmpty(),
    body('items').isArray({ min: 1 })
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ error: 'supplierId, warehouseId, and items are required' });

      const { supplierId, warehouseId, items, taxAmount = 0, shippingCost = 0, expectedDeliveryDate, notes } = req.body;
      let subtotal = 0;
      const poItems = [];
      for (const item of items) {
        const prod = await WholesaleProduct.findOne({
          _id: item.wholesaleProductId,
          wholesalerId: req.wholesaler._id
        })
          .populate('medicineId', 'name')
          .lean();
        if (!prod) return res.status(404).json({ error: 'Product not found in catalog' });
        const orderedQty = Number(item.orderedQty);
        const purchasePrice = Number(item.purchasePrice);
        const lineTotal = Number((orderedQty * purchasePrice).toFixed(2));
        subtotal += lineTotal;
        poItems.push({
          wholesaleProductId: prod._id,
          medicineId: prod.medicineId._id,
          medicineName: prod.medicineId?.name || prod.sku,
          sku: prod.sku,
          orderedQty,
          receivedQty: 0,
          purchasePrice,
          lineTotal
        });
      }

      const totalAmount = Number((subtotal + Number(taxAmount) + Number(shippingCost)).toFixed(2));
      const poNumber = `WPO-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

      const po = await WholesalePurchaseOrder.create({
        wholesalerId: req.wholesaler._id,
        supplierId,
        warehouseId,
        poNumber,
        items: poItems,
        subtotal,
        taxAmount: Number(taxAmount),
        shippingCost: Number(shippingCost),
        totalAmount,
        status: 'ORDERED',
        expectedDeliveryDate: expectedDeliveryDate || null,
        notes: notes || '',
        createdBy: req.user.id
      });

      const supplier = await WholesaleSupplier.findById(supplierId).lean();
      await WholesaleInvoice.create({
        wholesalerId: req.wholesaler._id,
        invoiceNumber: `SINV-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
        invoiceType: 'SUPPLIER',
        wholesalePurchaseOrderId: po._id,
        supplierId,
        partyName: supplier?.name || 'Supplier',
        subtotal,
        taxAmount: Number(taxAmount),
        totalAmount,
        paidAmount: 0,
        balanceDue: totalAmount,
        status: 'UNPAID'
      });

      res.status(201).json({ purchaseOrder: po });
    } catch (error) {
      res.status(500).json({ error: 'Failed to create purchase order' });
    }
  }
);

// Receive partial or full PO delivery into warehouse batches
router.post('/purchase-orders/:id/receive', checkPermission('wholesaler_purchases', 'update'), async (req, res) => {
  try {
    const { receivedItems, supplierInvoiceNumber } = req.body;
    if (!Array.isArray(receivedItems) || receivedItems.length === 0) {
      return res.status(400).json({ error: 'receivedItems array is required' });
    }

    const po = await withTransaction(async (session) => {
      const opts = session ? { session } : {};
      const order = await WholesalePurchaseOrder.findOne({
        _id: req.params.id,
        wholesalerId: req.wholesaler._id
      }).session(session || null);
      if (!order) throw new Error('Purchase order not found');
      if (['RECEIVED', 'CANCELLED'].includes(order.status)) {
        throw new Error(`Cannot receive items on PO with status ${order.status}`);
      }

      const supplier = await WholesaleSupplier.findById(order.supplierId).session(session || null);

      for (const rec of receivedItems) {
        const item = order.items.id(rec.itemId) || order.items.find((i) => String(i.wholesaleProductId) === String(rec.wholesaleProductId));
        if (!item) throw new Error('PO item not found');
        const qty = Number(rec.quantity);
        if (!qty || qty <= 0) continue;
        if (item.receivedQty + qty > item.orderedQty) {
          throw new Error(`Received quantity exceeds ordered quantity for ${item.medicineName}`);
        }
        if (!rec.batchNumber || !rec.expiryDate) {
          throw new Error(`Batch number and expiry date are required for ${item.medicineName}`);
        }

        const expDate = new Date(rec.expiryDate);
        if (expDate <= new Date()) {
          throw new Error(`Cannot receive expired batch for ${item.medicineName}`);
        }

        item.receivedQty += qty;

        const product = await WholesaleProduct.findById(item.wholesaleProductId).session(session || null);
        const prevQty = product.availableQty;
        product.availableQty += qty;
        await product.save(opts);

        let batch = await WholesaleBatch.findOne({
          wholesalerId: req.wholesaler._id,
          warehouseId: order.warehouseId,
          wholesaleProductId: product._id,
          batchNumber: String(rec.batchNumber).trim()
        }).session(session || null);

        if (batch) {
          batch.quantity += qty;
          batch.availableQty += qty;
          await batch.save(opts);
        } else {
          const [createdBatch] = await WholesaleBatch.create([{
            wholesalerId: req.wholesaler._id,
            warehouseId: order.warehouseId,
            wholesaleProductId: product._id,
            medicineId: product.medicineId,
            batchNumber: String(rec.batchNumber).trim(),
            manufacturingDate: rec.manufacturingDate || null,
            expiryDate: expDate,
            purchasePrice: item.purchasePrice,
            sellingPrice: product.wholesalePrice,
            quantity: qty,
            availableQty: qty,
            supplierId: order.supplierId,
            supplierName: supplier?.name || ''
          }], opts);
          batch = createdBatch;
        }

        await WholesaleStockMovement.create([{
          wholesalerId: req.wholesaler._id,
          warehouseId: order.warehouseId,
          wholesaleBatchId: batch._id,
          wholesaleProductId: product._id,
          type: 'receive',
          quantity: qty,
          previousQty: prevQty,
          newQty: product.availableQty,
          reason: `Received from PO ${order.poNumber}`,
          referenceType: 'purchase_order',
          referenceId: order._id,
          referenceNumber: order.poNumber,
          performedBy: req.user.id
        }], opts);
      }

      const allReceived = order.items.every((i) => i.receivedQty >= i.orderedQty);
      const anyReceived = order.items.some((i) => i.receivedQty > 0);
      order.status = allReceived ? 'RECEIVED' : anyReceived ? 'PARTIALLY_RECEIVED' : order.status;
      if (supplierInvoiceNumber) order.supplierInvoiceNumber = supplierInvoiceNumber;
      await order.save(opts);
      return order;
    });

    res.json({ purchaseOrder: po });
  } catch (error) {
    res.status(400).json({ error: error.message || 'Failed to receive PO items' });
  }
});

// ================= DELIVERIES =================
router.get('/deliveries', checkPermission('wholesaler_deliveries', 'read'), async (req, res) => {
  try {
    const deliveries = await WholesaleDelivery.find({ wholesalerId: req.wholesaler._id })
      .populate('wholesaleOrderId', 'orderNumber pharmacyName totalAmount status')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ deliveries });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch deliveries' });
  }
});

router.post(
  '/deliveries',
  checkPermission('wholesaler_deliveries', 'create'),
  [body('wholesaleOrderId').notEmpty()],
  async (req, res) => {
    try {
      const order = await WholesaleOrder.findOne({
        _id: req.body.wholesaleOrderId,
        wholesalerId: req.wholesaler._id
      }).lean();
      if (!order) return res.status(404).json({ error: 'Order not found' });

      const deliveryNumber = `WDEL-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
      const delivery = await WholesaleDelivery.create({
        wholesalerId: req.wholesaler._id,
        wholesaleOrderId: order._id,
        deliveryNumber,
        driverName: req.body.driverName || '',
        driverPhone: req.body.driverPhone || '',
        vehicleInfo: req.body.vehicleInfo || '',
        deliveryAddress: req.body.deliveryAddress || order.deliveryAddress || 'Customer Address',
        status: req.body.driverName ? 'ASSIGNED' : 'PENDING',
        notes: req.body.notes || ''
      });
      res.status(201).json({ delivery });
    } catch (error) {
      res.status(500).json({ error: 'Failed to create delivery record' });
    }
  }
);

router.patch('/deliveries/:id/status', checkPermission('wholesaler_deliveries', 'update'), async (req, res) => {
  try {
    const { status, proofOfDelivery, receiverName, failureReason } = req.body;
    const delivery = await WholesaleDelivery.findOne({
      _id: req.params.id,
      wholesalerId: req.wholesaler._id
    });
    if (!delivery) return res.status(404).json({ error: 'Delivery not found' });

    delivery.status = status;
    if (status === 'DISPATCHED' && !delivery.dispatchedAt) delivery.dispatchedAt = new Date();
    if (status === 'DELIVERED') {
      delivery.deliveredAt = new Date();
      if (proofOfDelivery) delivery.proofOfDelivery = proofOfDelivery;
      if (receiverName) delivery.receiverName = receiverName;
    }
    if (status === 'FAILED' && failureReason) delivery.failureReason = failureReason;
    await delivery.save();

    const order = await WholesaleOrder.findById(delivery.wholesaleOrderId);
    if (order) {
      if (status === 'DISPATCHED' && ['CONFIRMED', 'PROCESSING', 'PACKED'].includes(order.status)) {
        order.status = 'DISPATCHED';
        order.history.push({
          status: 'DISPATCHED',
          action: 'DELIVERY_DISPATCHED',
          performedBy: req.user.id,
          performedByName: req.user.fullName
        });
        await order.save();
      } else if (status === 'DELIVERED' && order.status === 'DISPATCHED') {
        order.status = 'DELIVERED';
        order.history.push({
          status: 'DELIVERED',
          action: 'DELIVERY_CONFIRMED',
          performedBy: req.user.id,
          performedByName: req.user.fullName
        });
        await order.save();
      }
      await Notification.create({
        userId: order.pharmacyUserId,
        type: status === 'FAILED' ? 'alert' : 'info',
        category: 'sales',
        title: `Delivery ${delivery.deliveryNumber}: ${status}`,
        message: `Delivery for order ${order.orderNumber} is now ${status}.`,
        link: '/marketplace/orders'
      });
    }

    res.json({ delivery });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update delivery status' });
  }
});

// ================= FINANCE & PAYMENTS =================
router.get('/finance/invoices', checkPermission('wholesaler_finance', 'read'), async (req, res) => {
  try {
    const filter = { wholesalerId: req.wholesaler._id };
    if (req.query.invoiceType) filter.invoiceType = req.query.invoiceType;
    const invoices = await WholesaleInvoice.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ invoices });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch invoices' });
  }
});

router.post('/finance/invoices', checkPermission('wholesaler_finance', 'create'), async (req, res) => {
  try {
    const { wholesaleOrderId, dueDate } = req.body;
    const order = await WholesaleOrder.findOne({
      _id: wholesaleOrderId,
      wholesalerId: req.wholesaler._id
    }).lean();
    if (!order) return res.status(404).json({ error: 'Order not found' });

    const existing = await WholesaleInvoice.findOne({
      wholesalerId: req.wholesaler._id,
      wholesaleOrderId: order._id
    }).lean();
    if (existing) return res.json({ invoice: existing });

    const invoice = await WholesaleInvoice.create({
      wholesalerId: req.wholesaler._id,
      invoiceNumber: `WINV-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      invoiceType: 'CUSTOMER',
      wholesaleOrderId: order._id,
      wholesaleCustomerId: order.wholesaleCustomerId,
      partyName: order.pharmacyName,
      subtotal: order.subtotal,
      taxAmount: order.taxTotal,
      totalAmount: order.totalAmount,
      paidAmount: order.paidAmount || 0,
      balanceDue: Math.max(0, order.totalAmount - (order.paidAmount || 0)),
      dueDate: dueDate || new Date(Date.now() + 30 * 86400000),
      status: order.paidAmount >= order.totalAmount ? 'PAID' : order.paidAmount > 0 ? 'PARTIALLY_PAID' : 'UNPAID'
    });
    res.status(201).json({ invoice });
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate invoice' });
  }
});

router.get('/finance/payments', checkPermission('wholesaler_finance', 'read'), async (req, res) => {
  try {
    const payments = await WholesalePayment.find({ wholesalerId: req.wholesaler._id })
      .populate('invoiceId', 'invoiceNumber partyName totalAmount')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ payments });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch payments' });
  }
});

router.post('/finance/payments', checkPermission('wholesaler_finance', 'create'), async (req, res) => {
  try {
    const { invoiceId, direction = 'INBOUND', amount, paymentMethod, gatewayReference, notes, autoVerify = false } = req.body;
    const amt = Number(amount);
    if (!amt || amt <= 0) return res.status(400).json({ error: 'Valid payment amount is required' });

    const payment = await withTransaction(async (session) => {
      const opts = session ? { session } : {};
      const invoice = invoiceId
        ? await WholesaleInvoice.findOne({ _id: invoiceId, wholesalerId: req.wholesaler._id }).session(session || null)
        : null;
      if (invoiceId && !invoice) throw new Error('Invoice not found');

      // Never assume mobile/gateway payment succeeded without backend verification unless cash/verified
      const isVerified = Boolean(autoVerify) && paymentMethod === 'cash';
      const [created] = await WholesalePayment.create([{
        wholesalerId: req.wholesaler._id,
        paymentReference: `WPAY-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
        direction,
        invoiceId: invoice?._id || null,
        wholesaleOrderId: invoice?.wholesaleOrderId || null,
        wholesalePurchaseOrderId: invoice?.wholesalePurchaseOrderId || null,
        amount: amt,
        paymentMethod,
        gatewayReference: gatewayReference || '',
        status: isVerified ? 'VERIFIED' : 'PENDING_VERIFICATION',
        verifiedBy: isVerified ? req.user.id : null,
        verifiedAt: isVerified ? new Date() : null,
        recordedBy: req.user.id,
        notes: notes || ''
      }], opts);

      if (isVerified && invoice) {
        invoice.paidAmount += amt;
        invoice.balanceDue = Math.max(0, Number((invoice.totalAmount - invoice.paidAmount).toFixed(2)));
        invoice.status = invoice.balanceDue === 0 ? 'PAID' : 'PARTIALLY_PAID';
        await invoice.save(opts);

        if (invoice.wholesaleOrderId) {
          await WholesaleOrder.findByIdAndUpdate(
            invoice.wholesaleOrderId,
            {
              $set: {
                paidAmount: invoice.paidAmount,
                paymentStatus: invoice.balanceDue === 0 ? 'PAID' : 'PARTIALLY_PAID'
              }
            },
            opts
          );
        }
      }

      return created;
    });

    res.status(201).json({ payment });
  } catch (error) {
    res.status(400).json({ error: error.message || 'Failed to record payment' });
  }
});

// Backend payment verification (required for Telebirr/bank/card or pending payments)
router.patch('/finance/payments/:id/verify', checkPermission('wholesaler_finance', 'update'), async (req, res) => {
  try {
    const { approved = true } = req.body;
    const payment = await withTransaction(async (session) => {
      const opts = session ? { session } : {};
      const p = await WholesalePayment.findOne({
        _id: req.params.id,
        wholesalerId: req.wholesaler._id
      }).session(session || null);
      if (!p) throw new Error('Payment not found');
      if (p.status !== 'PENDING_VERIFICATION') {
        throw new Error(`Payment is already ${p.status}`);
      }

      if (!approved) {
        p.status = 'FAILED';
        await p.save(opts);
        return p;
      }

      p.status = 'VERIFIED';
      p.verifiedBy = req.user.id;
      p.verifiedAt = new Date();
      await p.save(opts);

      if (p.invoiceId) {
        const invoice = await WholesaleInvoice.findById(p.invoiceId).session(session || null);
        if (invoice) {
          invoice.paidAmount += p.amount;
          invoice.balanceDue = Math.max(0, Number((invoice.totalAmount - invoice.paidAmount).toFixed(2)));
          invoice.status = invoice.balanceDue === 0 ? 'PAID' : 'PARTIALLY_PAID';
          await invoice.save(opts);

          if (invoice.wholesaleOrderId) {
            const ord = await WholesaleOrder.findByIdAndUpdate(
              invoice.wholesaleOrderId,
              {
                $set: {
                  paidAmount: invoice.paidAmount,
                  paymentStatus: invoice.balanceDue === 0 ? 'PAID' : 'PARTIALLY_PAID'
                }
              },
              { new: true, ...opts }
            );
            if (ord) {
              await Notification.create([{
                userId: ord.pharmacyUserId,
                type: 'success',
                category: 'payment',
                title: `Payment Verified for ${ord.orderNumber}`,
                message: `Payment of ${p.amount} ETB via ${p.paymentMethod} has been verified.`,
                link: '/marketplace/orders'
              }], opts);
            }
          }
        }
      }

      return p;
    });

    res.json({ payment });
  } catch (error) {
    res.status(400).json({ error: error.message || 'Failed to verify payment' });
  }
});

router.get('/finance/credit-notes', checkPermission('wholesaler_finance', 'read'), async (req, res) => {
  try {
    const creditNotes = await WholesaleCreditNote.find({ wholesalerId: req.wholesaler._id })
      .populate('wholesaleCustomerId', 'pharmacyName')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ creditNotes });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load credit notes' });
  }
});

// ================= RETURNS & INSPECTION =================
router.get('/returns', checkPermission('wholesaler_returns', 'read'), async (req, res) => {
  try {
    const returns = await WholesaleReturn.find({ wholesalerId: req.wholesaler._id })
      .populate('wholesaleOrderId', 'orderNumber pharmacyName')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ returns });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load returns' });
  }
});

router.patch('/returns/:id/review', checkPermission('wholesaler_returns', 'approve'), async (req, res) => {
  try {
    const { approve, rejectionReason } = req.body;
    const ret = await WholesaleReturn.findOne({ _id: req.params.id, wholesalerId: req.wholesaler._id });
    if (!ret) return res.status(404).json({ error: 'Return request not found' });
    if (ret.status !== 'REQUESTED') return res.status(400).json({ error: 'Return already reviewed' });

    ret.status = approve ? 'APPROVED' : 'REJECTED';
    if (!approve) ret.rejectionReason = rejectionReason || 'Rejected by wholesaler';
    ret.reviewedBy = req.user.id;
    await ret.save();

    await Notification.create({
      userId: ret.pharmacyUserId,
      type: approve ? 'success' : 'alert',
      category: 'return',
      title: `Return ${ret.returnNumber} ${ret.status}`,
      message: `Your return request ${ret.returnNumber} was ${ret.status}.`,
      link: '/marketplace/orders'
    });

    res.json({ returnRequest: ret });
  } catch (error) {
    res.status(500).json({ error: 'Failed to review return' });
  }
});

// Inspect received return items (never auto-restock without explicit 'restock' disposition)
router.post('/returns/:id/inspect', checkPermission('wholesaler_returns', 'update'), async (req, res) => {
  try {
    const { items: inspectedItems, resolution = 'credit_note', warehouseId } = req.body;
    const ret = await withTransaction(async (session) => {
      const opts = session ? { session } : {};
      const r = await WholesaleReturn.findOne({ _id: req.params.id, wholesalerId: req.wholesaler._id }).session(session || null);
      if (!r) throw new Error('Return request not found');
      if (!['APPROVED', 'RECEIVED'].includes(r.status)) {
        throw new Error(`Return must be APPROVED or RECEIVED before inspection (current: ${r.status})`);
      }

      let totalCredit = 0;
      for (const insp of inspectedItems || []) {
        const item = r.items.id(insp.itemId) || r.items.find((i) => String(i.wholesaleProductId) === String(insp.wholesaleProductId));
        if (!item) continue;
        item.inspectedQty = Number(insp.inspectedQty ?? item.requestedQty);
        item.disposition = insp.disposition || 'quarantine';
        item.inspectionNotes = insp.inspectionNotes || '';
        totalCredit += item.inspectedQty * item.unitPrice;

        if (item.inspectedQty > 0 && warehouseId) {
          const prod = await WholesaleProduct.findById(item.wholesaleProductId).session(session || null);
          if (prod) {
            const prevQty = prod.availableQty;
            if (item.disposition === 'restock') {
              prod.availableQty += item.inspectedQty;
              await prod.save(opts);
            }
            await WholesaleStockMovement.create([{
              wholesalerId: req.wholesaler._id,
              warehouseId,
              wholesaleProductId: prod._id,
              type: item.disposition === 'restock' ? 'return_restock' : 'return_quarantine',
              quantity: item.disposition === 'restock' ? item.inspectedQty : 0,
              previousQty: prevQty,
              newQty: prod.availableQty,
              reason: `Return ${r.returnNumber} inspected (${item.disposition})`,
              referenceType: 'return',
              referenceId: r._id,
              referenceNumber: r.returnNumber,
              performedBy: req.user.id
            }], opts);
          }
        }
      }

      r.totalReturnAmount = Number(totalCredit.toFixed(2));
      r.resolution = resolution;
      r.status = 'COMPLETED';
      r.inspectedBy = req.user.id;
      await r.save(opts);

      if (resolution === 'credit_note' && totalCredit > 0) {
        await WholesaleCreditNote.create([{
          wholesalerId: req.wholesaler._id,
          creditNoteNumber: `WCN-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
          wholesaleCustomerId: r.wholesaleCustomerId,
          wholesaleReturnId: r._id,
          amount: r.totalReturnAmount,
          reason: `Credit note for return ${r.returnNumber}`,
          issuedBy: req.user.id
        }], opts);
      }

      await WholesaleOrder.findByIdAndUpdate(r.wholesaleOrderId, { $set: { status: 'RETURNED' } }, opts);
      return r;
    });

    res.json({ returnRequest: ret });
  } catch (error) {
    res.status(400).json({ error: error.message || 'Failed to inspect return' });
  }
});

module.exports = router;

