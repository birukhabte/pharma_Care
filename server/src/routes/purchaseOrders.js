const express = require('express');
const router = express.Router();
const PurchaseOrder = require('../models/PurchaseOrder');
const Medicine = require('../models/Medicine');
const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const authenticate = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');

// Get all purchase orders
router.get('/', authenticate, checkPermission('purchase_orders', 'read'), async (req, res) => {
  try {
    const { status, supplierId, page = 1, limit = 50 } = req.query;
    
    const query = {};
    if (status) query.status = status;
    if (supplierId) query.supplierId = supplierId;

    const orders = await PurchaseOrder.find(query)
      .populate('supplierId', 'name contactPerson phone')
      .populate('createdBy', 'fullName')
      .populate('approvedBy', 'fullName')
      .sort({ orderDate: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await PurchaseOrder.countDocuments(query);

    res.json({
      orders,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      total: count
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get purchase order by ID
router.get('/:id', authenticate, checkPermission('purchase_orders', 'read'), async (req, res) => {
  try {
    const order = await PurchaseOrder.findById(req.params.id)
      .populate('supplierId')
      .populate('items.medicineId')
      .populate('createdBy', 'fullName')
      .populate('approvedBy', 'fullName')
      .populate('receivedBy', 'fullName');
    
    if (!order) {
      return res.status(404).json({ message: 'Purchase order not found' });
    }
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create purchase order
router.post('/', authenticate, checkPermission('purchase_orders', 'create'), async (req, res) => {
  try {
    const orderData = {
      ...req.body,
      createdBy: req.user.id
    };
    const order = new PurchaseOrder(orderData);
    const newOrder = await order.save();
    res.status(201).json(newOrder);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Update purchase order
router.put('/:id', authenticate, checkPermission('purchase_orders', 'update'), async (req, res) => {
  try {
    const order = await PurchaseOrder.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!order) {
      return res.status(404).json({ message: 'Purchase order not found' });
    }
    res.json(order);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Approve purchase order
router.patch('/:id/approve', authenticate, checkPermission('purchase_orders', 'approve'), async (req, res) => {
  try {
    const order = await PurchaseOrder.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Purchase order not found' });
    }

    order.status = 'approved';
    order.approvedBy = req.user.id;
    await order.save();

    res.json(order);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Receive purchase order
router.patch('/:id/receive', authenticate, checkPermission('purchase_orders', 'update'), async (req, res) => {
  try {
    const { receivedItems } = req.body || {};
    const order = await PurchaseOrder.findById(req.params.id).populate('supplierId', 'name');
    
    if (!order) {
      return res.status(404).json({ message: 'Purchase order not found' });
    }
    if (order.status === 'received') {
      return res.status(400).json({ message: 'Purchase order has already been received' });
    }

    const supplierName = order.supplierId?.name || 'Supplier';
    const itemsToReceive = Array.isArray(receivedItems) && receivedItems.length > 0
      ? receivedItems
      : order.items.map((it) => ({
          itemType: it.itemType || 'medicine',
          medicineId: it.medicineId,
          productId: it.productId,
          medicineName: it.medicineName,
          category: it.category,
          unit: it.unit,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          sellingPrice: it.sellingPrice,
          batchNumber: it.batchNumber,
          productionDate: it.productionDate,
          expiryDate: it.expiryDate,
          received: true,
        }));

    for (const rec of itemsToReceive) {
      if (rec.received === false) continue;
      const qty = Number(rec.quantity) || 0;
      if (qty <= 0) continue;

      if (rec.itemType === 'non-medicine') {
        let product = rec.productId ? await Product.findById(rec.productId) : null;
        if (!product && rec.medicineName) {
          product = await Product.findOne({ name: new RegExp(`^${String(rec.medicineName).trim()}$`, 'i') });
        }
        if (product) {
          product.currentStock = (Number(product.currentStock) || 0) + qty;
          await product.save();
        } else if (rec.medicineName) {
          const count = await Product.countDocuments();
          let seq = count + 1;
          let sku = `PRD-${String(seq).padStart(4, '0')}`;
          while (await Product.exists({ sku })) {
            seq += 1;
            sku = `PRD-${String(seq).padStart(4, '0')}`;
          }
          await Product.create({
            name: String(rec.medicineName).trim(),
            category: rec.category || 'Medical Supplies',
            sku,
            unit: rec.unit || 'Pieces',
            unitPrice: Number(rec.sellingPrice ?? rec.unitPrice) || 0,
            currentStock: qty,
            minStock: 10,
            maxStock: 1000,
            location: 'Pharmacy',
          });
        }
        continue;
      }

      let medicine = rec.medicineId ? await Medicine.findById(rec.medicineId) : null;
      if (medicine) {
        const previousStock = medicine.stockQty;
        const newStock = previousStock + qty;
        medicine.stockQty = newStock;
        medicine.status = newStock === 0
          ? 'out_of_stock'
          : newStock <= medicine.reorderLevel
            ? 'low_stock'
            : 'active';
        if (rec.batchNumber) {
          medicine.batchNumber = String(rec.batchNumber).trim();
        }
        await medicine.save();

        await StockMovement.create({
          medicineId: medicine._id,
          type: 'in',
          quantity: qty,
          previousStock,
          newStock,
          reason: `Purchase order ${order.orderNumber} received`,
          referenceType: 'purchase',
          referenceId: order._id,
          referenceNumber: order.orderNumber,
          performedBy: req.user.id,
        });
      } else if (rec.medicineName) {
        const count = await Medicine.countDocuments();
        let seq = count + 1;
        let sku = `MED-${String(seq).padStart(4, '0')}`;
        while (await Medicine.exists({ hsnCode: sku })) {
          seq += 1;
          sku = `MED-${String(seq).padStart(4, '0')}`;
        }
        const year = new Date().getFullYear();
        let batchSeq = count + 1;
        let batchNumber = rec.batchNumber ? String(rec.batchNumber).trim() : `BATCH-${year}-${String(batchSeq).padStart(4, '0')}`;
        if (!rec.batchNumber) {
          while (await Medicine.exists({ batchNumber })) {
            batchSeq += 1;
            batchNumber = `BATCH-${year}-${String(batchSeq).padStart(4, '0')}`;
          }
        }
        const newMed = await Medicine.create({
          name: String(rec.medicineName).trim(),
          genericName: String(rec.medicineName).trim(),
          category: rec.category || 'General',
          dosageForm: rec.unit || 'Tablet',
          hsnCode: sku,
          batchNumber,
          stockQty: qty,
          reorderLevel: 10,
          costPrice: Number(rec.unitPrice) || 0,
          unitPrice: Number(rec.sellingPrice ?? rec.unitPrice) || 0,
          supplier: supplierName,
          productionDate: rec.productionDate || undefined,
          expiryDate: rec.expiryDate || undefined,
          status: qty <= 10 ? 'low_stock' : 'active',
        });

        await StockMovement.create({
          medicineId: newMed._id,
          type: 'in',
          quantity: qty,
          previousStock: 0,
          newStock: qty,
          reason: `Purchase order ${order.orderNumber} received (new medicine)`,
          referenceType: 'purchase',
          referenceId: order._id,
          referenceNumber: order.orderNumber,
          performedBy: req.user.id,
        });
      }
    }

    const allReceived = itemsToReceive.every((item) => item.received !== false);
    
    order.status = allReceived ? 'received' : 'partially_received';
    order.actualDeliveryDate = new Date();
    order.receivedBy = req.user.id;

    await order.save();
    res.json(order);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Delete purchase order
router.delete('/:id', authenticate, checkPermission('purchase_orders', 'delete'), async (req, res) => {
  try {
    const order = await PurchaseOrder.findByIdAndDelete(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Purchase order not found' });
    }
    res.json({ message: 'Purchase order deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
