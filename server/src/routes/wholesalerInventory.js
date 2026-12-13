const express = require('express');
const { body, validationResult } = require('express-validator');
const Warehouse = require('../models/Warehouse');
const WholesaleProduct = require('../models/WholesaleProduct');
const WholesaleBatch = require('../models/WholesaleBatch');
const WholesaleStockMovement = require('../models/WholesaleStockMovement');
const authMiddleware = require('../middleware/auth');
const { checkPermission, requireWholesaler } = require('../middleware/rbac');
const withTransaction = require('../utils/withTransaction');

const router = express.Router();

router.use(authMiddleware, requireWholesaler({ requireApproved: true }));

// Warehouses CRUD
router.get('/warehouses', checkPermission('wholesaler_inventory', 'read'), async (req, res) => {
  try {
    const warehouses = await Warehouse.find({ wholesalerId: req.wholesaler._id })
      .sort({ isDefault: -1, createdAt: 1 })
      .lean();
    res.json({ warehouses });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch warehouses' });
  }
});

router.post(
  '/warehouses',
  checkPermission('wholesaler_inventory', 'create'),
  [
    body('name').trim().notEmpty().withMessage('Warehouse name is required'),
    body('code').trim().notEmpty().withMessage('Warehouse code is required')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0]?.msg || 'Validation failed' });
      }
      const existingCount = await Warehouse.countDocuments({ wholesalerId: req.wholesaler._id });
      const warehouse = await Warehouse.create({
        wholesalerId: req.wholesaler._id,
        name: req.body.name.trim(),
        code: req.body.code.trim().toUpperCase(),
        address: req.body.address || '',
        region: req.body.region || req.wholesaler.region,
        city: req.body.city || req.wholesaler.city,
        managerName: req.body.managerName || '',
        phone: req.body.phone || '',
        isDefault: req.body.isDefault !== undefined ? Boolean(req.body.isDefault) : existingCount === 0
      });
      res.status(201).json({ warehouse });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({ error: 'Warehouse code already exists' });
      }
      res.status(500).json({ error: 'Failed to create warehouse' });
    }
  }
);

// List batches
router.get('/batches', checkPermission('wholesaler_inventory', 'read'), async (req, res) => {
  try {
    const { warehouseId, wholesaleProductId, status } = req.query;
    const filter = { wholesalerId: req.wholesaler._id };
    if (warehouseId) filter.warehouseId = warehouseId;
    if (wholesaleProductId) filter.wholesaleProductId = wholesaleProductId;
    if (status && status !== 'all') filter.status = status;

    const batches = await WholesaleBatch.find(filter)
      .populate('warehouseId', 'name code')
      .populate({
        path: 'wholesaleProductId',
        select: 'sku wholesalePrice medicineId',
        populate: { path: 'medicineId', select: 'name genericName strength dosageForm' }
      })
      .sort({ expiryDate: 1 })
      .lean();
    res.json({ batches });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch batches' });
  }
});

// Receive stock into a warehouse batch
router.post(
  '/batches/receive',
  checkPermission('wholesaler_inventory', 'create'),
  [
    body('wholesaleProductId').notEmpty().withMessage('Product is required'),
    body('warehouseId').notEmpty().withMessage('Warehouse is required'),
    body('batchNumber').trim().notEmpty().withMessage('Batch number is required'),
    body('expiryDate').isISO8601().withMessage('Valid expiry date is required'),
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
    body('purchasePrice').isFloat({ min: 0 }).withMessage('Valid purchase price is required')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0]?.msg || 'Validation failed' });
      }

      const {
        wholesaleProductId,
        warehouseId,
        batchNumber,
        manufacturingDate,
        expiryDate,
        quantity,
        purchasePrice,
        sellingPrice,
        supplierId,
        supplierName,
        notes
      } = req.body;

      const expDate = new Date(expiryDate);
      if (expDate <= new Date()) {
        return res.status(400).json({ error: 'Cannot receive already expired stock into active inventory' });
      }

      const result = await withTransaction(async (session) => {
        const opts = session ? { session } : {};
        const product = await WholesaleProduct.findOne({
          _id: wholesaleProductId,
          wholesalerId: req.wholesaler._id
        }).session(session || null);
        if (!product) throw new Error('Wholesale product not found');

        const warehouse = await Warehouse.findOne({
          _id: warehouseId,
          wholesalerId: req.wholesaler._id
        }).session(session || null);
        if (!warehouse) throw new Error('Warehouse not found');

        const qty = Number(quantity);
        let batch = await WholesaleBatch.findOne({
          wholesalerId: req.wholesaler._id,
          warehouseId: warehouse._id,
          wholesaleProductId: product._id,
          batchNumber: batchNumber.trim()
        }).session(session || null);

        const expiryDays = req.wholesaler.settings?.expiryAlertDays || 90;
        const isExpiringSoon = expDate <= new Date(Date.now() + expiryDays * 86400000);
        const batchStatus = isExpiringSoon ? 'expiring_soon' : 'active';

        if (batch) {
          batch.quantity += qty;
          batch.availableQty += qty;
          batch.purchasePrice = Number(purchasePrice);
          batch.sellingPrice = Number(sellingPrice ?? product.wholesalePrice);
          batch.status = batchStatus;
          await batch.save(opts);
        } else {
          const [created] = await WholesaleBatch.create([{
            wholesalerId: req.wholesaler._id,
            warehouseId: warehouse._id,
            wholesaleProductId: product._id,
            medicineId: product.medicineId,
            batchNumber: batchNumber.trim(),
            manufacturingDate: manufacturingDate || null,
            expiryDate: expDate,
            purchasePrice: Number(purchasePrice),
            sellingPrice: Number(sellingPrice ?? product.wholesalePrice),
            quantity: qty,
            availableQty: qty,
            supplierId: supplierId || null,
            supplierName: supplierName || '',
            status: batchStatus
          }], opts);
          batch = created;
        }

        const previousQty = product.availableQty;
        product.availableQty += qty;
        await product.save(opts);

        await WholesaleStockMovement.create([{
          wholesalerId: req.wholesaler._id,
          warehouseId: warehouse._id,
          wholesaleBatchId: batch._id,
          wholesaleProductId: product._id,
          type: 'receive',
          quantity: qty,
          previousQty,
          newQty: product.availableQty,
          reason: 'Stock received',
          referenceType: 'purchase_order',
          performedBy: req.user.id,
          notes: notes || ''
        }], opts);

        return batch;
      });

      res.status(201).json({ batch: result });
    } catch (error) {
      res.status(400).json({ error: error.message || 'Failed to receive stock' });
    }
  }
);

// Adjust, mark damaged, mark expired, or quarantine batch stock
router.post(
  '/batches/:id/adjust',
  checkPermission('wholesaler_inventory', 'update'),
  [
    body('type').isIn(['adjustment', 'damaged', 'expired', 'quarantined']).withMessage('Invalid adjustment type'),
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
    body('reason').trim().notEmpty().withMessage('Reason is required')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0]?.msg || 'Validation failed' });
      }

      const { type, quantity, reason, direction = 'decrease' } = req.body;
      const qty = Number(quantity);

      const batch = await withTransaction(async (session) => {
        const opts = session ? { session } : {};
        const b = await WholesaleBatch.findOne({
          _id: req.params.id,
          wholesalerId: req.wholesaler._id
        }).session(session || null);
        if (!b) throw new Error('Batch not found');

        const product = await WholesaleProduct.findById(b.wholesaleProductId).session(session || null);
        if (!product) throw new Error('Product not found');

        const previousQty = product.availableQty;

        if (type === 'adjustment' && direction === 'increase') {
          b.quantity += qty;
          b.availableQty += qty;
          product.availableQty += qty;
        } else {
          if (b.availableQty < qty) {
            throw new Error(`Insufficient available quantity in batch (${b.availableQty})`);
          }
          b.availableQty -= qty;
          product.availableQty = Math.max(0, product.availableQty - qty);
          if (type === 'damaged') b.damagedQty += qty;
          if (type === 'quarantined') {
            b.quarantinedQty += qty;
            if (b.availableQty === 0) b.status = 'quarantined';
          }
          if (type === 'expired') b.status = 'expired';
        }

        if (b.availableQty === 0 && b.status === 'active') {
          b.status = 'depleted';
        }

        await b.save(opts);
        await product.save(opts);

        await WholesaleStockMovement.create([{
          wholesalerId: req.wholesaler._id,
          warehouseId: b.warehouseId,
          wholesaleBatchId: b._id,
          wholesaleProductId: product._id,
          type: type === 'quarantined' ? 'adjustment' : type,
          quantity: direction === 'increase' ? qty : -qty,
          previousQty,
          newQty: product.availableQty,
          reason,
          referenceType: 'adjustment',
          performedBy: req.user.id
        }], opts);

        return b;
      });

      res.json({ batch });
    } catch (error) {
      res.status(400).json({ error: error.message || 'Failed to adjust batch' });
    }
  }
);

// Transfer stock between warehouses
router.post(
  '/batches/transfer',
  checkPermission('wholesaler_inventory', 'update'),
  [
    body('sourceBatchId').notEmpty(),
    body('targetWarehouseId').notEmpty(),
    body('quantity').isInt({ min: 1 })
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: 'Valid sourceBatchId, targetWarehouseId, and quantity are required' });
      }
      const { sourceBatchId, targetWarehouseId, quantity, notes } = req.body;
      const qty = Number(quantity);

      const result = await withTransaction(async (session) => {
        const opts = session ? { session } : {};
        const source = await WholesaleBatch.findOne({
          _id: sourceBatchId,
          wholesalerId: req.wholesaler._id
        }).session(session || null);
        if (!source) throw new Error('Source batch not found');
        if (String(source.warehouseId) === String(targetWarehouseId)) {
          throw new Error('Target warehouse must be different from source warehouse');
        }
        if (source.availableQty < qty) {
          throw new Error(`Insufficient available quantity in source batch (${source.availableQty})`);
        }
        if (['expired', 'quarantined', 'recalled'].includes(source.status)) {
          throw new Error(`Cannot transfer batch with status ${source.status}`);
        }

        const targetWarehouse = await Warehouse.findOne({
          _id: targetWarehouseId,
          wholesalerId: req.wholesaler._id
        }).session(session || null);
        if (!targetWarehouse) throw new Error('Target warehouse not found');

        source.availableQty -= qty;
        source.quantity -= qty;
        if (source.availableQty === 0) source.status = 'depleted';
        await source.save(opts);

        let targetBatch = await WholesaleBatch.findOne({
          wholesalerId: req.wholesaler._id,
          warehouseId: targetWarehouse._id,
          wholesaleProductId: source.wholesaleProductId,
          batchNumber: source.batchNumber
        }).session(session || null);

        if (targetBatch) {
          targetBatch.quantity += qty;
          targetBatch.availableQty += qty;
          await targetBatch.save(opts);
        } else {
          const [created] = await WholesaleBatch.create([{
            wholesalerId: req.wholesaler._id,
            warehouseId: targetWarehouse._id,
            wholesaleProductId: source.wholesaleProductId,
            medicineId: source.medicineId,
            batchNumber: source.batchNumber,
            manufacturingDate: source.manufacturingDate,
            expiryDate: source.expiryDate,
            purchasePrice: source.purchasePrice,
            sellingPrice: source.sellingPrice,
            quantity: qty,
            availableQty: qty,
            supplierId: source.supplierId,
            supplierName: source.supplierName,
            status: source.status === 'depleted' ? 'active' : source.status
          }], opts);
          targetBatch = created;
        }

        await WholesaleStockMovement.insertMany([
          {
            wholesalerId: req.wholesaler._id,
            warehouseId: source.warehouseId,
            toWarehouseId: targetWarehouse._id,
            wholesaleBatchId: source._id,
            wholesaleProductId: source.wholesaleProductId,
            type: 'transfer_out',
            quantity: -qty,
            previousQty: source.availableQty + qty,
            newQty: source.availableQty,
            reason: `Transferred to ${targetWarehouse.name}`,
            referenceType: 'transfer',
            performedBy: req.user.id,
            notes: notes || ''
          },
          {
            wholesalerId: req.wholesaler._id,
            warehouseId: targetWarehouse._id,
            toWarehouseId: source.warehouseId,
            wholesaleBatchId: targetBatch._id,
            wholesaleProductId: source.wholesaleProductId,
            type: 'transfer_in',
            quantity: qty,
            previousQty: targetBatch.availableQty - qty,
            newQty: targetBatch.availableQty,
            reason: `Received transfer from warehouse`,
            referenceType: 'transfer',
            performedBy: req.user.id,
            notes: notes || ''
          }
        ], opts);

        return { source, targetBatch };
      });

      res.json(result);
    } catch (error) {
      res.status(400).json({ error: error.message || 'Transfer failed' });
    }
  }
);

// Inventory alerts
router.get('/alerts', checkPermission('wholesaler_inventory', 'read'), async (req, res) => {
  try {
    const now = new Date();
    const expiryDays = req.wholesaler.settings?.expiryAlertDays || 90;
    const expiryCutoff = new Date(now.getTime() + expiryDays * 86400000);
    const lowStockThreshold = req.wholesaler.settings?.lowStockThreshold || 20;

    const [lowStock, outOfStock, expiringSoon, expired, damagedOrQuarantined] = await Promise.all([
      WholesaleProduct.find({
        wholesalerId: req.wholesaler._id,
        status: 'active',
        availableQty: { $gt: 0, $lte: lowStockThreshold }
      })
        .populate('medicineId', 'name genericName strength')
        .lean(),
      WholesaleProduct.find({
        wholesalerId: req.wholesaler._id,
        status: 'active',
        availableQty: { $lte: 0 }
      })
        .populate('medicineId', 'name genericName strength')
        .lean(),
      WholesaleBatch.find({
        wholesalerId: req.wholesaler._id,
        availableQty: { $gt: 0 },
        expiryDate: { $gt: now, $lte: expiryCutoff }
      })
        .populate('medicineId', 'name')
        .populate('warehouseId', 'name')
        .lean(),
      WholesaleBatch.find({
        wholesalerId: req.wholesaler._id,
        $or: [{ expiryDate: { $lte: now }, availableQty: { $gt: 0 } }, { status: 'expired' }]
      })
        .populate('medicineId', 'name')
        .populate('warehouseId', 'name')
        .lean(),
      WholesaleBatch.find({
        wholesalerId: req.wholesaler._id,
        $or: [{ damagedQty: { $gt: 0 } }, { quarantinedQty: { $gt: 0 } }, { status: 'quarantined' }]
      })
        .populate('medicineId', 'name')
        .populate('warehouseId', 'name')
        .lean()
    ]);

    res.json({ lowStock, outOfStock, expiringSoon, expired, damagedOrQuarantined });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load inventory alerts' });
  }
});

// Stock movements history
router.get('/movements', checkPermission('wholesaler_inventory', 'read'), async (req, res) => {
  try {
    const { type, warehouseId, limit = 100 } = req.query;
    const filter = { wholesalerId: req.wholesaler._id };
    if (type) filter.type = type;
    if (warehouseId) filter.warehouseId = warehouseId;

    const movements = await WholesaleStockMovement.find(filter)
      .populate('warehouseId', 'name code')
      .populate({
        path: 'wholesaleProductId',
        select: 'sku medicineId',
        populate: { path: 'medicineId', select: 'name' }
      })
      .populate('performedBy', 'fullName email')
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .lean();
    res.json({ movements });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch stock movements' });
  }
});

module.exports = router;

