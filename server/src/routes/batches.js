const express = require('express');
const router = express.Router();
const Batch = require('../models/Batch');
const Medicine = require('../models/Medicine');
const authenticate = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');
const withTransaction = require('../utils/withTransaction');

// List batches (FEFO ordered by default)
router.get('/', authenticate, checkPermission('inventory', 'read'), async (req, res) => {
  try {
    const { medicineId, status } = req.query;
    const query = {};
    if (medicineId) query.medicine = medicineId;
    if (status && status !== 'all') query.status = status;

    const batches = await Batch.find(query)
      .populate('medicine', 'name category')
      .sort({ expiryDate: 1 })
      .lean();
    res.json({ batches, total: batches.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create batch and sync medicine stock
router.post('/', authenticate, checkPermission('inventory', 'create'), async (req, res) => {
  try {
    const { medicine, batchNumber, manufacturingDate, expiryDate, quantity, costPrice, mrp, supplier } = req.body;
    const qty = Number(quantity);
    if (!medicine || !batchNumber || !expiryDate || !Number.isFinite(qty) || qty <= 0) {
      return res.status(400).json({ message: 'medicine, batchNumber, expiryDate, and positive quantity are required' });
    }

    const batch = await withTransaction(async (session) => {
      const sOpt = session ? { session } : {};
      const med = await Medicine.findById(medicine).session(session || null);
      if (!med) {
        const err = new Error('Medicine not found');
        err.status = 404;
        throw err;
      }

      const [created] = await Batch.create([{
        medicine: med._id,
        batchNumber: String(batchNumber).trim(),
        manufacturingDate: manufacturingDate ? new Date(manufacturingDate) : undefined,
        expiryDate: new Date(expiryDate),
        quantity: qty,
        remainingQty: qty,
        costPrice: Number(costPrice ?? med.costPrice) || 0,
        mrp: Number(mrp ?? med.unitPrice) || 0,
        supplier: supplier || med.supplier || 'Unknown',
        status: new Date(expiryDate) <= new Date() ? 'expired' : 'active',
      }], sOpt);

      med.stockQty = (Number(med.stockQty) || 0) + qty;
      med.batchCount = (Number(med.batchCount) || 0) + 1;
      await med.save(sOpt);
      return created;
    });

    res.status(201).json(batch);
  } catch (error) {
    res.status(error.status || 400).json({ message: error.message });
  }
});

// Recall a batch
router.patch('/:id/recall', authenticate, checkPermission('inventory', 'update'), async (req, res) => {
  try {
    const batch = await withTransaction(async (session) => {
      const sOpt = session ? { session } : {};
      const b = await Batch.findById(req.params.id).session(session || null);
      if (!b) {
        const err = new Error('Batch not found');
        err.status = 404;
        throw err;
      }
      if (b.status === 'recalled') return b;

      const deduct = Number(b.remainingQty) || 0;
      b.status = 'recalled';
      b.remainingQty = 0;
      await b.save(sOpt);

      if (deduct > 0) {
        await Medicine.findByIdAndUpdate(
          b.medicine,
          { $inc: { stockQty: -deduct } },
          sOpt
        );
      }
      return b;
    });

    res.json(batch);
  } catch (error) {
    res.status(error.status || 400).json({ message: error.message });
  }
});

module.exports = router;

