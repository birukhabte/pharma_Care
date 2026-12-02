const express = require('express');
const { body, validationResult } = require('express-validator');
const authMiddleware = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');
const Medicine = require('../models/Medicine');
const notificationService = require('../services/notificationService');

const router = express.Router();

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function findDuplicateMedicine({ name, strength, batchNumber, expiryDate, excludeId }) {
  const trimmedName = String(name || '').trim();
  if (!trimmedName) return null;

  const query = {
    name: new RegExp(`^${escapeRegex(trimmedName)}$`, 'i')
  };

  const trimmedStrength = String(strength || '').trim();
  if (trimmedStrength && trimmedStrength.toLowerCase() !== 'n/a') {
    query.strength = new RegExp(`^${escapeRegex(trimmedStrength)}$`, 'i');
  }

  const trimmedBatch = String(batchNumber || '').trim();
  if (trimmedBatch) {
    query.batchNumber = new RegExp(`^${escapeRegex(trimmedBatch)}$`, 'i');
  } else {
    query.$and = query.$and || [];
    query.$and.push({ $or: [{ batchNumber: '' }, { batchNumber: null }, { batchNumber: { $exists: false } }] });
  }

  if (expiryDate) {
    const dt = new Date(expiryDate);
    if (!Number.isNaN(dt.getTime())) {
      const dayKey = dt.toISOString().split('T')[0];
      query.expiryDate = {
        $gte: new Date(`${dayKey}T00:00:00.000Z`),
        $lte: new Date(`${dayKey}T23:59:59.999Z`)
      };
    }
  } else {
    query.$and = query.$and || [];
    query.$and.push({ $or: [{ expiryDate: null }, { expiryDate: { $exists: false } }] });
  }

  if (excludeId) {
    query._id = { $ne: excludeId };
  }

  return Medicine.findOne(query).lean();
}

router.get('/', authMiddleware, checkPermission('medicines', 'read'), async (req, res) => {
  try {
    const startTime = Date.now();
    const { status, category, search, page = 1, limit = 100 } = req.query;
    
    const query = {};
    if (status && status !== 'all') query.status = status;
    if (category && category !== 'all') query.category = category;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { genericName: { $regex: search, $options: 'i' } },
        { manufacturer: { $regex: search, $options: 'i' } }
      ];
    }

    // Use lean() for faster queries and select only needed fields
    const medicines = await Medicine.find(query)
      .select('name genericName category manufacturer stockQty reorderLevel unitPrice costPrice supplier status dosageForm strength hsnCode gstRate schedule batchNumber location productionDate expiryDate createdAt updatedAt')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .lean()
      .exec();
    
    const queryEndTime = Date.now();
    console.log(`Medicines query took ${queryEndTime - startTime}ms, count: ${medicines.length}`);

    res.json({ medicines, total: medicines.length });
  } catch (error) {
    console.error('Medicines route error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

async function generateNextMedicineCodes() {
  const count = await Medicine.countDocuments();
  let seq = count + 1;
  let sku = `MED-${String(seq).padStart(4, '0')}`;
  while (await Medicine.exists({ hsnCode: sku })) {
    seq += 1;
    sku = `MED-${String(seq).padStart(4, '0')}`;
  }

  const year = new Date().getFullYear();
  let batchSeq = count + 1;
  let batchNumber = `BATCH-${year}-${String(batchSeq).padStart(4, '0')}`;
  while (await Medicine.exists({ batchNumber })) {
    batchSeq += 1;
    batchNumber = `BATCH-${year}-${String(batchSeq).padStart(4, '0')}`;
  }

  return { sku, batchNumber };
}

router.get('/next-codes', authMiddleware, checkPermission('medicines', 'read'), async (req, res) => {
  try {
    const codes = await generateNextMedicineCodes();
    res.json(codes);
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate medicine codes' });
  }
});

router.get('/:id', authMiddleware, checkPermission('medicines', 'read'), async (req, res) => {
  try {
    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) {
      return res.status(404).json({ error: 'Medicine not found' });
    }
    res.json(medicine);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post(
  '/',
  authMiddleware,
  checkPermission('medicines', 'create'),
  [
    body('name').notEmpty().withMessage('Medicine name is required'),
    body('genericName').optional(),
    body('category').notEmpty().withMessage('Category is required'),
    body('unitPrice').optional().isFloat({ min: 0 }).withMessage('Valid unit price is required'),
    body('costPrice').optional().isFloat({ min: 0 }).withMessage('Valid cost price is required'),
    body('productionDate').optional().isISO8601().withMessage('Production date must be a valid date'),
    body('expiryDate').optional().isISO8601().withMessage('Expiry date must be a valid date')
      .custom((value, { req }) => {
        if (value && req.body.productionDate && new Date(value) <= new Date(req.body.productionDate)) {
          throw new Error('Expiry date must be after production date');
        }
        return true;
      })
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const payload = { ...req.body };
      if (!payload.hsnCode || !String(payload.hsnCode).trim() || !payload.batchNumber || !String(payload.batchNumber).trim()) {
        const autoCodes = await generateNextMedicineCodes();
        if (!payload.hsnCode || !String(payload.hsnCode).trim()) {
          payload.hsnCode = autoCodes.sku;
        }
        if (!payload.batchNumber || !String(payload.batchNumber).trim()) {
          payload.batchNumber = autoCodes.batchNumber;
        }
      }

      const duplicate = await findDuplicateMedicine({
        name: payload.name,
        strength: payload.strength,
        batchNumber: payload.batchNumber,
        expiryDate: payload.expiryDate
      });
      if (duplicate) {
        return res.status(409).json({
          error: 'Duplicate medicine record',
          message: `Medicine "${String(payload.name).trim()}" with the same batch number and expiry date already exists in inventory.`
        });
      }

      const newMedicine = new Medicine(payload);
      await newMedicine.save();
      res.status(201).json(newMedicine);
    } catch (error) {
      console.error('Error creating medicine:', error);
      res.status(500).json({ error: 'Server error', details: error.message });
    }
  }
);

router.put('/:id', authMiddleware, checkPermission('medicines', 'update'), async (req, res) => {
  try {
    const oldMedicine = await Medicine.findById(req.params.id);

    if (req.body.name || req.body.batchNumber !== undefined || req.body.expiryDate !== undefined) {
      const duplicate = await findDuplicateMedicine({
        name: req.body.name ?? oldMedicine?.name,
        strength: req.body.strength ?? oldMedicine?.strength,
        batchNumber: req.body.batchNumber !== undefined ? req.body.batchNumber : oldMedicine?.batchNumber,
        expiryDate: req.body.expiryDate !== undefined ? req.body.expiryDate : oldMedicine?.expiryDate,
        excludeId: req.params.id
      });
      if (duplicate) {
        return res.status(409).json({
          error: 'Duplicate medicine record',
          message: `Medicine "${String(req.body.name ?? oldMedicine?.name).trim()}" with the same batch number and expiry date already exists in inventory.`
        });
      }
    }
    
    const medicine = await Medicine.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!medicine) {
      return res.status(404).json({ error: 'Medicine not found' });
    }

    // Check for stock level changes and trigger notifications
    if (oldMedicine && oldMedicine.stockQty !== medicine.stockQty) {
      if (medicine.stockQty === 0) {
        await notificationService.notifyOutOfStock(medicine);
      } else if (medicine.stockQty <= medicine.reorderLevel && oldMedicine.stockQty > medicine.reorderLevel) {
        await notificationService.notifyLowStock(medicine);
      }
    }

    // Check for price changes
    if (oldMedicine && oldMedicine.unitPrice !== medicine.unitPrice) {
      await notificationService.notifyPriceChange(medicine, oldMedicine.unitPrice, medicine.unitPrice);
    }
    
    res.json(medicine);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.patch('/:id', authMiddleware, checkPermission('medicines', 'update'), async (req, res) => {
  try {
    const oldMedicine = await Medicine.findById(req.params.id);
    
    const medicine = await Medicine.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!medicine) {
      return res.status(404).json({ error: 'Medicine not found' });
    }

    // Check for stock level changes and trigger notifications
    if (oldMedicine && oldMedicine.stockQty !== medicine.stockQty) {
      if (medicine.stockQty === 0) {
        await notificationService.notifyOutOfStock(medicine);
      } else if (medicine.stockQty <= medicine.reorderLevel && oldMedicine.stockQty > medicine.reorderLevel) {
        await notificationService.notifyLowStock(medicine);
      }
    }

    // Check for price changes
    if (oldMedicine && oldMedicine.unitPrice !== medicine.unitPrice) {
      await notificationService.notifyPriceChange(medicine, oldMedicine.unitPrice, medicine.unitPrice);
    }
    
    res.json(medicine);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.delete('/:id', authMiddleware, checkPermission('medicines', 'delete'), async (req, res) => {
  try {
    const medicine = await Medicine.findByIdAndDelete(req.params.id);
    
    if (!medicine) {
      return res.status(404).json({ error: 'Medicine not found' });
    }
    
    res.json({ message: 'Medicine deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.delete('/', authMiddleware, checkPermission('medicines', 'delete'), async (req, res) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids)) {
      return res.status(400).json({ error: 'ids must be an array' });
    }

    await Medicine.deleteMany({ _id: { $in: ids } });
    res.json({ message: `${ids.length} medicines deleted successfully` });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
// Commit on 2024-06-8 at 18:9
// Commit on 2024-06-24 at 12:42
// Commit on 2024-06-27 at 15:50
