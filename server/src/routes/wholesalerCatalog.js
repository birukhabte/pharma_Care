const express = require('express');
const { body, validationResult } = require('express-validator');
const Medicine = require('../models/Medicine');
const WholesaleProduct = require('../models/WholesaleProduct');
const WholesalePricingRule = require('../models/WholesalePricingRule');
const authMiddleware = require('../middleware/auth');
const { checkPermission, requireWholesaler } = require('../middleware/rbac');
const { calculateWholesaleUnitPrice } = require('../utils/wholesalePricing');
const { logAudit } = require('../utils/auditLogger');

const router = express.Router();

router.use(authMiddleware, requireWholesaler({ requireApproved: true }));

// Search shared Medicine catalog to avoid duplicates
router.get('/medicines/search', checkPermission('wholesaler_catalog', 'read'), async (req, res) => {
  try {
    const { q = '', category, manufacturer, limit = 25 } = req.query;
    const filter = {};
    if (q) {
      const rx = new RegExp(q, 'i');
      filter.$or = [{ name: rx }, { genericName: rx }, { manufacturer: rx }];
    }
    if (category) filter.category = category;
    if (manufacturer) filter.manufacturer = new RegExp(manufacturer, 'i');

    const medicines = await Medicine.find(filter)
      .select('name genericName category manufacturer dosageForm strength schedule gstRate hsnCode')
      .limit(Number(limit))
      .lean();
    res.json({ medicines });
  } catch (error) {
    res.status(500).json({ error: 'Failed to search shared medicine catalog' });
  }
});

// List wholesaler products with filters & pagination
router.get('/products', checkPermission('wholesaler_catalog', 'read'), async (req, res) => {
  try {
    const { search, category, manufacturer, status, page = 1, limit = 25 } = req.query;
    const filter = { wholesalerId: req.wholesaler._id };
    if (status && status !== 'all') {
      filter.status = status;
    } else {
      filter.status = { $ne: 'archived' };
    }

    let products = await WholesaleProduct.find(filter)
      .populate('medicineId', 'name genericName category manufacturer dosageForm strength schedule')
      .sort({ createdAt: -1 })
      .lean();

    if (search) {
      const s = search.toLowerCase();
      products = products.filter(
        (p) =>
          p.sku?.toLowerCase().includes(s) ||
          p.barcode?.toLowerCase().includes(s) ||
          p.brandName?.toLowerCase().includes(s) ||
          p.medicineId?.name?.toLowerCase().includes(s) ||
          p.medicineId?.genericName?.toLowerCase().includes(s)
      );
    }
    if (category) {
      products = products.filter((p) => p.medicineId?.category === category);
    }
    if (manufacturer) {
      const m = manufacturer.toLowerCase();
      products = products.filter((p) => p.medicineId?.manufacturer?.toLowerCase().includes(m));
    }

    const total = products.length;
    const start = (Math.max(1, Number(page)) - 1) * Number(limit);
    const paginated = products.slice(start, start + Number(limit));

    res.json({
      products: paginated,
      pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / Number(limit)) }
    });
  } catch (error) {
    console.error('List wholesale products error:', error);
    res.status(500).json({ error: 'Failed to fetch wholesale products' });
  }
});

// Create wholesale product (reusing existing Medicine or creating shared Medicine if absent)
router.post(
  '/products',
  checkPermission('wholesaler_catalog', 'create'),
  [
    body('sku').trim().notEmpty().withMessage('SKU is required'),
    body('wholesalePrice').isFloat({ min: 0 }).withMessage('Valid wholesale price is required'),
    body('moq').optional().isInt({ min: 1 }).withMessage('MOQ must be at least 1')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0]?.msg || 'Validation failed' });
      }

      const {
        medicineId,
        medicineName,
        genericName,
        category,
        manufacturer,
        dosageForm,
        strength,
        schedule,
        sku,
        barcode,
        brandName,
        unitOfMeasurement,
        description,
        images,
        prescriptionRequired,
        wholesalePrice,
        moq,
        reorderLevel,
        status
      } = req.body;

      let resolvedMedicine = null;
      if (medicineId) {
        resolvedMedicine = await Medicine.findById(medicineId);
      } else if (medicineName) {
        resolvedMedicine = await Medicine.findOne({
          name: new RegExp(`^${medicineName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
          ...(strength ? { strength: new RegExp(`^${strength.trim()}$`, 'i') } : {})
        });
        if (!resolvedMedicine) {
          resolvedMedicine = await Medicine.create({
            name: medicineName.trim(),
            genericName: genericName?.trim() || '',
            category: category?.trim() || 'General',
            manufacturer: manufacturer?.trim() || 'Unknown',
            dosageForm: dosageForm?.trim() || 'Tablet',
            strength: strength?.trim() || 'N/A',
            schedule: schedule || 'H',
            stockQty: 0,
            unitPrice: 0,
            costPrice: 0,
            status: 'active'
          });
        }
      }

      if (!resolvedMedicine) {
        return res.status(400).json({ error: 'Either medicineId or medicineName is required' });
      }

      const duplicate = await WholesaleProduct.findOne({
        wholesalerId: req.wholesaler._id,
        $or: [{ medicineId: resolvedMedicine._id }, { sku: sku.trim() }]
      }).lean();
      if (duplicate) {
        return res.status(409).json({ error: 'Product with this medicine or SKU already exists in your catalog' });
      }

      const product = await WholesaleProduct.create({
        wholesalerId: req.wholesaler._id,
        medicineId: resolvedMedicine._id,
        sku: sku.trim(),
        barcode: barcode?.trim() || '',
        brandName: brandName?.trim() || '',
        unitOfMeasurement: unitOfMeasurement?.trim() || 'Pack',
        description: description?.trim() || '',
        images: Array.isArray(images) ? images : [],
        prescriptionRequired:
          prescriptionRequired !== undefined
            ? Boolean(prescriptionRequired)
            : resolvedMedicine.schedule !== 'OTC',
        wholesalePrice: Number(wholesalePrice),
        moq: Number(moq || 1),
        reorderLevel: Number(reorderLevel || 20),
        status: status || 'active'
      });

      const populated = await WholesaleProduct.findById(product._id)
        .populate('medicineId', 'name genericName category manufacturer dosageForm strength schedule')
        .lean();

      await logAudit({
        userId: req.user.id,
        userName: req.user.fullName,
        action: 'create',
        entity: 'WholesaleProduct',
        entityId: product._id,
        changes: { after: { sku: product.sku, wholesalePrice: product.wholesalePrice } },
        req
      });

      res.status(201).json({ product: populated });
    } catch (error) {
      console.error('Create wholesale product error:', error);
      res.status(500).json({ error: 'Failed to create wholesale product' });
    }
  }
);

// Update wholesale product
router.put('/products/:id', checkPermission('wholesaler_catalog', 'update'), async (req, res) => {
  try {
    const product = await WholesaleProduct.findOne({
      _id: req.params.id,
      wholesalerId: req.wholesaler._id
    });
    if (!product) {
      return res.status(404).json({ error: 'Wholesale product not found' });
    }

    const allowed = [
      'sku',
      'barcode',
      'brandName',
      'unitOfMeasurement',
      'description',
      'images',
      'prescriptionRequired',
      'wholesalePrice',
      'moq',
      'reorderLevel',
      'status'
    ];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        product[key] = req.body[key];
      }
    }
    await product.save();

    const populated = await WholesaleProduct.findById(product._id)
      .populate('medicineId', 'name genericName category manufacturer dosageForm strength schedule')
      .lean();
    res.json({ product: populated });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update wholesale product' });
  }
});

// Archive / delete wholesale product
router.delete('/products/:id', checkPermission('wholesaler_catalog', 'delete'), async (req, res) => {
  try {
    const product = await WholesaleProduct.findOne({
      _id: req.params.id,
      wholesalerId: req.wholesaler._id
    });
    if (!product) {
      return res.status(404).json({ error: 'Wholesale product not found' });
    }
    product.status = 'archived';
    await product.save();
    res.json({ message: 'Product archived', product });
  } catch (error) {
    res.status(500).json({ error: 'Failed to archive product' });
  }
});

// Bulk import products
router.post('/products/bulk-import', checkPermission('wholesaler_catalog', 'create'), async (req, res) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'items array is required' });
    }

    const results = { created: 0, skipped: 0, errors: [] };
    for (const item of items) {
      try {
        if (!item.medicineName || !item.sku || item.wholesalePrice === undefined) {
          results.skipped++;
          results.errors.push(`Missing required fields for SKU ${item.sku || 'unknown'}`);
          continue;
        }
        let med = await Medicine.findOne({
          name: new RegExp(`^${String(item.medicineName).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
        });
        if (!med) {
          med = await Medicine.create({
            name: String(item.medicineName).trim(),
            genericName: item.genericName || '',
            category: item.category || 'General',
            manufacturer: item.manufacturer || 'Unknown',
            dosageForm: item.dosageForm || 'Tablet',
            strength: item.strength || 'N/A',
            schedule: item.schedule || 'H',
            stockQty: 0
          });
        }
        const exists = await WholesaleProduct.findOne({
          wholesalerId: req.wholesaler._id,
          $or: [{ medicineId: med._id }, { sku: String(item.sku).trim() }]
        }).lean();
        if (exists) {
          results.skipped++;
          continue;
        }
        await WholesaleProduct.create({
          wholesalerId: req.wholesaler._id,
          medicineId: med._id,
          sku: String(item.sku).trim(),
          barcode: item.barcode || '',
          brandName: item.brandName || '',
          unitOfMeasurement: item.unitOfMeasurement || 'Pack',
          wholesalePrice: Number(item.wholesalePrice),
          moq: Number(item.moq || 1),
          reorderLevel: Number(item.reorderLevel || 20),
          status: 'active'
        });
        results.created++;
      } catch (err) {
        results.skipped++;
        results.errors.push(err.message);
      }
    }
    res.json(results);
  } catch (error) {
    res.status(500).json({ error: 'Bulk import failed' });
  }
});

// Export products
router.get('/products/export', checkPermission('wholesaler_catalog', 'read'), async (req, res) => {
  try {
    const products = await WholesaleProduct.find({
      wholesalerId: req.wholesaler._id,
      status: { $ne: 'archived' }
    })
      .populate('medicineId', 'name genericName category manufacturer dosageForm strength schedule')
      .lean();
    res.json({ products });
  } catch (error) {
    res.status(500).json({ error: 'Failed to export products' });
  }
});

// Pricing Rules CRUD
router.get('/pricing-rules', checkPermission('wholesaler_pricing', 'read'), async (req, res) => {
  try {
    const filter = { wholesalerId: req.wholesaler._id };
    if (req.query.wholesaleProductId) filter.wholesaleProductId = req.query.wholesaleProductId;
    const rules = await WholesalePricingRule.find(filter)
      .populate({
        path: 'wholesaleProductId',
        select: 'sku wholesalePrice medicineId',
        populate: { path: 'medicineId', select: 'name strength' }
      })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ rules });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch pricing rules' });
  }
});

router.post(
  '/pricing-rules',
  checkPermission('wholesaler_pricing', 'create'),
  [
    body('wholesaleProductId').notEmpty().withMessage('Product is required'),
    body('ruleType').isIn(['bulk_tier', 'customer_specific', 'promotional']).withMessage('Valid ruleType is required')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0]?.msg || 'Validation failed' });
      }
      const product = await WholesaleProduct.findOne({
        _id: req.body.wholesaleProductId,
        wholesalerId: req.wholesaler._id
      }).lean();
      if (!product) {
        return res.status(404).json({ error: 'Wholesale product not found' });
      }
      const rule = await WholesalePricingRule.create({
        wholesalerId: req.wholesaler._id,
        wholesaleProductId: product._id,
        ruleType: req.body.ruleType,
        wholesaleCustomerId: req.body.wholesaleCustomerId || null,
        label: req.body.label || '',
        minQty: Number(req.body.minQty || 1),
        maxQty: req.body.maxQty ? Number(req.body.maxQty) : null,
        unitPrice: req.body.unitPrice !== undefined && req.body.unitPrice !== '' ? Number(req.body.unitPrice) : null,
        discountPercent: Number(req.body.discountPercent || 0),
        validFrom: req.body.validFrom || null,
        validTo: req.body.validTo || null,
        isActive: req.body.isActive !== undefined ? Boolean(req.body.isActive) : true
      });
      res.status(201).json({ rule });
    } catch (error) {
      res.status(500).json({ error: 'Failed to create pricing rule' });
    }
  }
);

router.delete('/pricing-rules/:id', checkPermission('wholesaler_pricing', 'delete'), async (req, res) => {
  try {
    const deleted = await WholesalePricingRule.findOneAndDelete({
      _id: req.params.id,
      wholesalerId: req.wholesaler._id
    });
    if (!deleted) return res.status(404).json({ error: 'Pricing rule not found' });
    res.json({ message: 'Pricing rule deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete pricing rule' });
  }
});

router.post('/pricing-rules/preview', checkPermission('wholesaler_pricing', 'read'), async (req, res) => {
  try {
    const { wholesaleProductId, quantity, wholesaleCustomerId } = req.body;
    const product = await WholesaleProduct.findOne({
      _id: wholesaleProductId,
      wholesalerId: req.wholesaler._id
    }).lean();
    if (!product) return res.status(404).json({ error: 'Product not found' });
    const result = await calculateWholesaleUnitPrice({
      wholesalerId: req.wholesaler._id,
      wholesaleProduct: product,
      quantity: Number(quantity || 1),
      wholesaleCustomerId
    });
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to preview price' });
  }
});

module.exports = router;

