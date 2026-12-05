const express = require('express');
const router = express.Router();
const StockMovement = require('../models/StockMovement');
const Medicine = require('../models/Medicine');
const authenticate = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');
const withTransaction = require('../utils/withTransaction');
const { logAudit } = require('../utils/auditLogger');

// Get all stock movements
router.get('/', authenticate, checkPermission('inventory', 'read'), async (req, res) => {
  try {
    const { medicineId, type, startDate, endDate, page = 1, limit = 100 } = req.query;
    
    const query = {};
    if (medicineId) query.medicineId = medicineId;
    if (type) query.type = type;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const movements = await StockMovement.find(query)
      .populate('medicineId', 'name genericName')
      .populate('batchId', 'batchNumber')
      .populate('performedBy', 'fullName')
      .sort({ date: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await StockMovement.countDocuments(query);

    res.json({
      movements,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      total: count
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get stock movement by ID
router.get('/:id', authenticate, checkPermission('inventory', 'read'), async (req, res) => {
  try {
    const movement = await StockMovement.findById(req.params.id)
      .populate('medicineId')
      .populate('batchId')
      .populate('performedBy', 'fullName');
    
    if (!movement) {
      return res.status(404).json({ message: 'Stock movement not found' });
    }
    res.json(movement);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create stock movement (adjustment)
router.post('/', authenticate, checkPermission('inventory', 'update'), async (req, res) => {
  try {
    const { medicineId, quantity, type, reason, direction } = req.body;
    const qty = Number(quantity);
    if (!medicineId || !Number.isFinite(qty) || qty <= 0 || !reason) {
      return res.status(400).json({ message: 'medicineId, positive quantity, and reason are required' });
    }
    
    const movement = await withTransaction(async (session) => {
      const sOpt = session ? { session } : {};
      const med = await Medicine.findById(medicineId).session(session || null);
      if (!med) {
        const err = new Error('Medicine not found');
        err.status = 404;
        throw err;
      }

      const prevStock = med.stockQty;
      let nextStock = prevStock;
      if (type === 'in' || type === 'return' || (type === 'adjustment' && direction === 'add')) {
        nextStock = prevStock + qty;
      } else if (type === 'out' || type === 'adjustment' || type === 'expired' || type === 'damaged') {
        nextStock = prevStock - qty;
      } else {
        const err = new Error('Invalid stock movement type');
        err.status = 400;
        throw err;
      }

      if (nextStock < 0) {
        const err = new Error(`Insufficient stock. Available: ${prevStock}`);
        err.status = 400;
        throw err;
      }

      const mov = new StockMovement({
        ...req.body,
        quantity: qty,
        previousStock: prevStock,
        newStock: nextStock,
        performedBy: req.user.id
      });
      await mov.save(sOpt);

      med.stockQty = nextStock;
      med.status = nextStock === 0
        ? 'out_of_stock'
        : nextStock <= med.reorderLevel
          ? 'low_stock'
          : 'active';
      await med.save(sOpt);

      return mov;
    });

    await logAudit({
      req,
      action: 'update',
      entity: 'StockMovement',
      entityId: movement._id,
      changes: { before: { stockQty: movement.previousStock }, after: { stockQty: movement.newStock, type: movement.type, reason: movement.reason } },
    });

    res.status(201).json(movement);
  } catch (error) {
    res.status(error.status || 400).json({ message: error.message });
  }
});

// Get stock history for a medicine
router.get('/medicine/:medicineId/history', authenticate, checkPermission('inventory', 'read'), async (req, res) => {
  try {
    const movements = await StockMovement.find({ medicineId: req.params.medicineId })
      .populate('batchId', 'batchNumber')
      .populate('performedBy', 'fullName')
      .sort({ date: -1 })
      .limit(100);

    res.json(movements);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
