const express = require('express');
const { body, validationResult } = require('express-validator');
const Medicine = require('../models/Medicine');
const MedicineCatalogRequest = require('../models/MedicineCatalogRequest');
const WholesaleProduct = require('../models/WholesaleProduct');
const WholesalePricingRule = require('../models/WholesalePricingRule');
const WholesaleCategory = require('../models/WholesaleCategory');
const WholesaleUnit = require('../models/WholesaleUnit');
const UnitHierarchy = require('../models/UnitHierarchy');
const WholesaleOrder = require('../models/WholesaleOrder');
const WholesaleCustomer = require('../models/WholesaleCustomer');
const User = require('../models/User');
const Notification = require('../models/Notification');
const authMiddleware = require('../middleware/auth');
const { checkPermission, requireWholesaler } = require('../middleware/rbac');
const { calculateWholesaleUnitPrice, validateBulkTiers } = require('../utils/wholesalePricing');
const { logAudit } = require('../utils/auditLogger');

const router = express.Router();

router.use(authMiddleware, requireWholesaler({ requireApproved: true }));

function checkActivationEligibility({ wholesaler, wholesalePrice, efdaRegistrationNumber, efdaExpiryDate, medicine }) {
  if (!wholesaler || wholesaler.status !== 'APPROVED') {
    return 'Wholesaler must be APPROVED to activate products';
  }
  if (!wholesalePrice || Number(wholesalePrice) <= 0) {
    return 'Product cannot be activated without a wholesale price above 0';
  }
  const regNum = efdaRegistrationNumber || medicine?.efdaRegistrationNumber;
  const expDate = efdaExpiryDate || medicine?.efdaExpiryDate;
  if (!regNum || !expDate) {
    return 'Product cannot be activated without EFDA registration number and expiry date';
  }
  if (new Date(expDate) <= new Date()) {
    return 'Product cannot be activated because EFDA registration is expired';
  }
  return null;
}

function buildPackSummary(packaging, fallbackUnit = 'Pack') {
  const sellingUnit = packaging?.sellingUnit || fallbackUnit;
  const levels = Array.isArray(packaging?.levels) ? packaging.levels : [];
  const match = levels.find((l) => l.name?.toLowerCase() === sellingUnit.toLowerCase());
  if (match && match.conversionFactor > 1) {
    return `${sellingUnit} of ${match.conversionFactor}`;
  }
  return sellingUnit;
}

async function generateNextSku(wholesalerId) {
  const existing = await WholesaleProduct.find({ wholesalerId }).select('sku').lean();
  let maxNum = 0;
  const used = new Set();
  for (const p of existing) {
    if (!p.sku) continue;
    used.add(p.sku.toUpperCase());
    const m = String(p.sku).match(/^SKU-(\d+)$/i);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  let nextNum = Math.max(maxNum + 1, existing.length + 1);
  let candidate = `SKU-${String(nextNum).padStart(4, '0')}`;
  while (used.has(candidate)) {
    nextNum++;
    candidate = `SKU-${String(nextNum).padStart(4, '0')}`;
  }
  return candidate;
}

// Search shared Medicine catalog to avoid duplicates
router.get('/medicines/search', checkPermission('wholesaler_catalog', 'read'), async (req, res) => {
  try {
    const { q = '', category, manufacturer, limit = 25 } = req.query;
    const filter = {};
    if (q) {
      const rx = new RegExp(q, 'i');
      filter.$or = [{ name: rx }, { genericName: rx }, { manufacturer: rx }, { strength: rx }];
    }
    if (category) filter.category = category;
    if (manufacturer) filter.manufacturer = new RegExp(manufacturer, 'i');

    const medicines = await Medicine.find(filter)
      .select('name genericName category manufacturer dosageForm strength schedule controlled efdaRegistrationNumber efdaExpiryDate')
      .limit(Number(limit))
      .lean();
    res.json({ medicines });
  } catch (error) {
    res.status(500).json({ error: 'Failed to search shared medicine catalog' });
  }
});

// ================= WHOLESALER CATEGORIES =================
router.get('/categories', checkPermission('wholesaler_catalog', 'read'), async (req, res) => {
  try {
    const custom = await WholesaleCategory.find({ wholesalerId: req.wholesaler._id })
      .sort({ name: 1 })
      .lean();
    if (custom.length === 0) {
      const defaults = ['Analgesics', 'Antibiotics', 'Antidiabetics', 'Gastrointestinal', 'Cardiovascular', 'Vitamins & Supplements'];
      const seeded = await WholesaleCategory.insertMany(
        defaults.map((name) => ({ wholesalerId: req.wholesaler._id, name }))
      );
      return res.json({ categories: seeded });
    }
    res.json({ categories: custom });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load categories' });
  }
});

router.post(
  '/categories',
  checkPermission('wholesaler_catalog', 'create'),
  [body('name').trim().notEmpty().withMessage('Category name is required')],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ error: errors.array()[0]?.msg });
      const category = await WholesaleCategory.create({
        wholesalerId: req.wholesaler._id,
        name: req.body.name.trim(),
        description: req.body.description?.trim() || ''
      });
      res.status(201).json({ category });
    } catch (error) {
      if (error.code === 11000) return res.status(409).json({ error: 'Category already exists' });
      res.status(500).json({ error: 'Failed to create category' });
    }
  }
);

router.delete('/categories/:id', checkPermission('wholesaler_catalog', 'delete'), async (req, res) => {
  try {
    const deleted = await WholesaleCategory.findOneAndDelete({
      _id: req.params.id,
      wholesalerId: req.wholesaler._id
    });
    if (!deleted) return res.status(404).json({ error: 'Category not found' });
    res.json({ message: 'Category deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete category' });
  }
});

// ================= WHOLESALER UNITS & CONVERSIONS =================
router.get('/units', checkPermission('wholesaler_catalog', 'read'), async (req, res) => {
  try {
    const units = await WholesaleUnit.find({ wholesalerId: req.wholesaler._id })
      .sort({ isBaseUnit: -1, defaultConversionFactor: 1, name: 1 })
      .lean();
    if (units.length === 0) {
      const defaults = [
        { name: 'Tablet', defaultConversionFactor: 1, isBaseUnit: true },
        { name: 'Capsule', defaultConversionFactor: 1, isBaseUnit: true },
        { name: 'Bottle', defaultConversionFactor: 1, isBaseUnit: true },
        { name: 'Vial', defaultConversionFactor: 1, isBaseUnit: true },
        { name: 'Strip', defaultConversionFactor: 10, isBaseUnit: false },
        { name: 'Pack', defaultConversionFactor: 30, isBaseUnit: false },
        { name: 'Box', defaultConversionFactor: 100, isBaseUnit: false },
        { name: 'Carton', defaultConversionFactor: 2000, isBaseUnit: false }
      ];
      const seeded = await WholesaleUnit.insertMany(
        defaults.map((u) => ({ wholesalerId: req.wholesaler._id, ...u }))
      );
      return res.json({ units: seeded });
    }
    res.json({ units });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load units' });
  }
});

router.post(
  '/units',
  checkPermission('wholesaler_catalog', 'create'),
  [
    body('name').trim().notEmpty().withMessage('Unit name is required'),
    body('defaultConversionFactor').optional().isInt({ min: 1 }).withMessage('Conversion factor must be >= 1')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ error: errors.array()[0]?.msg });
      const unit = await WholesaleUnit.create({
        wholesalerId: req.wholesaler._id,
        name: req.body.name.trim(),
        defaultConversionFactor: Number(req.body.defaultConversionFactor || 1),
        isBaseUnit: Boolean(req.body.isBaseUnit)
      });
      res.status(201).json({ unit });
    } catch (error) {
      if (error.code === 11000) return res.status(409).json({ error: 'Unit already exists' });
      res.status(500).json({ error: 'Failed to create unit' });
    }
  }
);

router.put('/units/:id', checkPermission('wholesaler_catalog', 'update'), async (req, res) => {
  try {
    const unit = await WholesaleUnit.findOneAndUpdate(
      { _id: req.params.id, wholesalerId: req.wholesaler._id },
      {
        $set: {
          ...(req.body.name ? { name: req.body.name.trim() } : {}),
          ...(req.body.defaultConversionFactor !== undefined
            ? { defaultConversionFactor: Math.max(1, Number(req.body.defaultConversionFactor)) }
            : {}),
          ...(req.body.isBaseUnit !== undefined ? { isBaseUnit: Boolean(req.body.isBaseUnit) } : {})
        }
      },
      { new: true }
    );
    if (!unit) return res.status(404).json({ error: 'Unit not found' });
    res.json({ unit });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update unit' });
  }
});

router.delete('/units/:id', checkPermission('wholesaler_catalog', 'delete'), async (req, res) => {
  try {
    const deleted = await WholesaleUnit.findOneAndDelete({
      _id: req.params.id,
      wholesalerId: req.wholesaler._id
    });
    if (!deleted) return res.status(404).json({ error: 'Unit not found' });
    res.json({ message: 'Unit deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete unit' });
  }
});

// ================= UNIT HIERARCHIES (DEFAULTS + WHOLESALER OVERRIDES) =================
router.get('/unit-hierarchies', checkPermission('wholesaler_catalog', 'read'), async (req, res) => {
  try {
    const [globals, overrides] = await Promise.all([
      UnitHierarchy.find({ wholesalerId: null }).sort({ medicineType: 1 }).lean(),
      UnitHierarchy.find({ wholesalerId: req.wholesaler._id }).lean()
    ]);
    const overrideMap = Object.fromEntries(overrides.map((o) => [o.medicineType, o]));
    const merged = globals.map((g) => overrideMap[g.medicineType] || g);
    res.json({ hierarchies: merged });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load unit hierarchies' });
  }
});

router.put('/unit-hierarchies/:medicineType', checkPermission('wholesaler_catalog', 'update'), async (req, res) => {
  try {
    const { baseUnit, levels, defaultSellingUnit } = req.body;
    const updated = await UnitHierarchy.findOneAndUpdate(
      { wholesalerId: req.wholesaler._id, medicineType: req.params.medicineType },
      {
        $set: {
          wholesalerId: req.wholesaler._id,
          medicineType: req.params.medicineType,
          baseUnit,
          levels,
          defaultSellingUnit: defaultSellingUnit || 'Box'
        }
      },
      { upsert: true, new: true }
    );
    res.json({ hierarchy: updated });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update unit hierarchy' });
  }
});

// Request new medicine in shared catalog (when not found)
router.get('/medicine-requests', checkPermission('wholesaler_catalog', 'read'), async (req, res) => {
  try {
    const requests = await MedicineCatalogRequest.find({ wholesalerId: req.wholesaler._id })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ requests });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load medicine catalog requests' });
  }
});

router.post(
  '/medicine-requests',
  checkPermission('wholesaler_catalog', 'create'),
  [
    body('name').trim().notEmpty().withMessage('Medicine name is required'),
    body('genericName').trim().notEmpty().withMessage('Generic name is required'),
    body('strength').trim().notEmpty().withMessage('Strength is required'),
    body('dosageForm').trim().notEmpty().withMessage('Dosage form is required')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0]?.msg || 'Validation failed' });
      }
      const reqDoc = await MedicineCatalogRequest.create({
        wholesalerId: req.wholesaler._id,
        requestedBy: req.user.id,
        name: req.body.name.trim(),
        genericName: req.body.genericName.trim(),
        strength: req.body.strength.trim(),
        dosageForm: req.body.dosageForm.trim(),
        manufacturer: req.body.manufacturer?.trim() || '',
        category: req.body.category?.trim() || 'General',
        schedule: req.body.schedule || 'H',
        controlled: Boolean(req.body.controlled),
        efdaRegistrationNumber: req.body.efdaRegistrationNumber?.trim() || '',
        efdaExpiryDate: req.body.efdaExpiryDate || null,
        notes: req.body.notes?.trim() || ''
      });

      const admins = await User.find({ role: 'admin', status: 'active', accountType: { $ne: 'WHOLESALER' } })
        .select('_id')
        .lean();
      if (admins.length > 0) {
        await Notification.insertMany(
          admins.map((a) => ({
            userId: a._id,
            type: 'info',
            category: 'inventory',
            title: 'New Shared Medicine Catalog Request',
            message: `${req.wholesaler.businessName} requested adding "${reqDoc.name} ${reqDoc.strength}" to the shared catalog.`,
            link: '/admin/wholesalers',
            priority: 'medium'
          }))
        );
      }

      res.status(201).json({ request: reqDoc });
    } catch (error) {
      res.status(500).json({ error: 'Failed to submit medicine catalog request' });
    }
  }
);

// Get next incremental SKU for this wholesaler
router.get('/products/next-sku', checkPermission('wholesaler_catalog', 'read'), async (req, res) => {
  try {
    const sku = await generateNextSku(req.wholesaler._id);
    res.json({ sku });
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate next SKU' });
  }
});

// List wholesaler products with summary cards, filters & pagination
router.get('/products', checkPermission('wholesaler_catalog', 'read'), async (req, res) => {
  try {
    const {
      search,
      category,
      manufacturer,
      status = 'all',
      prescription,
      controlled,
      page = 1,
      limit = 20
    } = req.query;

    const allProducts = await WholesaleProduct.find({ wholesalerId: req.wholesaler._id })
      .populate('medicineId', 'name genericName category manufacturer dosageForm strength schedule controlled efdaRegistrationNumber efdaExpiryDate')
      .sort({ createdAt: -1 })
      .lean();

    const now = new Date();
    const nonArchived = allProducts.filter((p) => p.status !== 'archived');
    const summary = {
      total: nonArchived.length,
      active: nonArchived.filter((p) => p.status === 'active').length,
      inactive: nonArchived.filter((p) => p.status === 'inactive').length,
      missingPrice: nonArchived.filter((p) => !p.wholesalePrice || p.wholesalePrice <= 0).length,
      efdaExpired: nonArchived.filter((p) => {
        const exp = p.efdaExpiryDate || p.medicineId?.efdaExpiryDate;
        return !exp || new Date(exp) <= now;
      }).length
    };

    let filtered = allProducts;
    if (status && status !== 'all') {
      filtered = filtered.filter((p) => p.status === status);
    } else {
      filtered = filtered.filter((p) => p.status !== 'archived');
    }

    if (search) {
      const s = String(search).toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.sku?.toLowerCase().includes(s) ||
          p.barcode?.toLowerCase().includes(s) ||
          p.brandName?.toLowerCase().includes(s) ||
          p.medicineId?.name?.toLowerCase().includes(s) ||
          p.medicineId?.genericName?.toLowerCase().includes(s)
      );
    }
    if (category) {
      filtered = filtered.filter((p) => (p.wholesaleCategory || p.medicineId?.category) === category);
    }
    if (manufacturer) {
      const m = String(manufacturer).toLowerCase();
      filtered = filtered.filter((p) => p.medicineId?.manufacturer?.toLowerCase().includes(m));
    }
    if (prescription === 'rx') {
      filtered = filtered.filter((p) => p.prescriptionRequired === true);
    } else if (prescription === 'otc') {
      filtered = filtered.filter((p) => p.prescriptionRequired === false);
    }
    if (controlled === 'yes') {
      filtered = filtered.filter((p) => p.medicineId?.controlled === true);
    } else if (controlled === 'no') {
      filtered = filtered.filter((p) => !p.medicineId?.controlled);
    }

    const total = filtered.length;
    const pNum = Math.max(1, Number(page));
    const lNum = Math.max(1, Number(limit));
    const paginated = filtered.slice((pNum - 1) * lNum, pNum * lNum);

    res.json({
      products: paginated,
      summary,
      pagination: { total, page: pNum, limit: lNum, pages: Math.max(1, Math.ceil(total / lNum)) }
    });
  } catch (error) {
    console.error('List wholesale products error:', error);
    res.status(500).json({ error: 'Failed to fetch wholesale products' });
  }
});

// Create wholesale product (strictly requires existing shared medicineId)
router.post(
  '/products',
  checkPermission('wholesaler_catalog', 'create'),
  [
    body('medicineId').notEmpty().withMessage('Please select an existing medicine from the shared catalog'),
    body('sku').optional().trim(),
    body('wholesalePrice').isFloat({ gt: 0 }).withMessage('Wholesale price must be above 0'),
    body('moq').isInt({ min: 1 }).withMessage('MOQ must be at least 1')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0]?.msg || 'Validation failed' });
      }

      const {
        medicineId,
        sku,
        barcode,
        brandName,
        wholesaleCategory,
        unitOfMeasurement,
        packaging,
        description,
        images,
        coldChain,
        vatExempt,
        efdaRegistrationNumber,
        efdaExpiryDate,
        prescriptionRequired,
        wholesalePrice,
        moq,
        reorderLevel,
        status = 'inactive',
        quantityTiers
      } = req.body;

      const resolvedMedicine = await Medicine.findById(medicineId).lean();
      if (!resolvedMedicine) {
        return res.status(404).json({ error: 'Selected medicine was not found in the shared catalog' });
      }

      const sellingUnit = (packaging?.sellingUnit || unitOfMeasurement || 'Pack').trim();

      const existingSamePack = await WholesaleProduct.findOne({
        wholesalerId: req.wholesaler._id,
        medicineId: resolvedMedicine._id,
        unitOfMeasurement: sellingUnit
      }).lean();
      if (existingSamePack) {
        return res.status(409).json({
          error: `This medicine and pack size (${sellingUnit}) is already in your catalog`,
          existingProductId: existingSamePack._id
        });
      }

      const resolvedSku = sku && sku.trim() ? sku.trim() : await generateNextSku(req.wholesaler._id);

      const duplicateSku = await WholesaleProduct.findOne({
        wholesalerId: req.wholesaler._id,
        sku: resolvedSku
      }).lean();
      if (duplicateSku) {
        return res.status(409).json({
          error: `SKU ${resolvedSku} already exists in your catalog`,
          existingProductId: duplicateSku._id
        });
      }

      if (status === 'active') {
        const activationErr = checkActivationEligibility({
          wholesaler: req.wholesaler,
          wholesalePrice,
          efdaRegistrationNumber,
          efdaExpiryDate,
          medicine: resolvedMedicine
        });
        if (activationErr) {
          return res.status(400).json({ error: activationErr });
        }
      }

      if (Array.isArray(quantityTiers) && quantityTiers.length > 0) {
        const tierCheck = validateBulkTiers(quantityTiers);
        if (!tierCheck.valid) {
          return res.status(400).json({ error: tierCheck.error });
        }
      }

      const normalizedPackaging = {
        baseUnit: packaging?.baseUnit || resolvedMedicine.dosageForm || 'Unit',
        levels: Array.isArray(packaging?.levels) ? packaging.levels : [],
        sellingUnit,
        packSummary: buildPackSummary({ ...packaging, sellingUnit }, sellingUnit)
      };

      const product = await WholesaleProduct.create({
        wholesalerId: req.wholesaler._id,
        medicineId: resolvedMedicine._id,
        sku: resolvedSku,
        barcode: barcode?.trim() || '',
        brandName: brandName?.trim() || resolvedMedicine.name,
        wholesaleCategory: wholesaleCategory?.trim() || resolvedMedicine.category || 'General',
        unitOfMeasurement: sellingUnit,
        packaging: normalizedPackaging,
        description: description?.trim() || '',
        images: Array.isArray(images) ? images : [],
        coldChain: Boolean(coldChain),
        vatExempt: Boolean(vatExempt),
        efdaRegistrationNumber: efdaRegistrationNumber?.trim() || resolvedMedicine.efdaRegistrationNumber || '',
        efdaExpiryDate: efdaExpiryDate || resolvedMedicine.efdaExpiryDate || null,
        prescriptionRequired:
          prescriptionRequired !== undefined
            ? Boolean(prescriptionRequired)
            : resolvedMedicine.schedule !== 'OTC',
        wholesalePrice: Number(wholesalePrice),
        moq: Number(moq),
        reorderLevel: Number(reorderLevel || 20),
        status
      });

      if (Array.isArray(quantityTiers) && quantityTiers.length > 0) {
        await WholesalePricingRule.insertMany(
          quantityTiers.map((t) => ({
            wholesalerId: req.wholesaler._id,
            wholesaleProductId: product._id,
            ruleType: 'bulk_tier',
            label: `${t.minQty}${t.maxQty ? `-${t.maxQty}` : '+'} tier`,
            minQty: Number(t.minQty),
            maxQty: t.maxQty ? Number(t.maxQty) : null,
            unitPrice: Number(t.unitPrice),
            isActive: true
          }))
        );
      }

      const populated = await WholesaleProduct.findById(product._id)
        .populate('medicineId', 'name genericName category manufacturer dosageForm strength schedule controlled')
        .lean();

      await logAudit({
        userId: req.user.id,
        userName: req.user.fullName,
        action: 'create',
        entity: 'WholesaleProduct',
        entityId: product._id,
        changes: { after: { sku: product.sku, wholesalePrice: product.wholesalePrice, unit: sellingUnit } },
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
    }).populate('medicineId');
    if (!product) {
      return res.status(404).json({ error: 'Wholesale product not found' });
    }

    const nextPrice = req.body.wholesalePrice !== undefined ? Number(req.body.wholesalePrice) : product.wholesalePrice;
    const nextMoq = req.body.moq !== undefined ? Number(req.body.moq) : product.moq;
    if (nextPrice <= 0) return res.status(400).json({ error: 'Wholesale price must be above 0' });
    if (nextMoq < 1) return res.status(400).json({ error: 'MOQ must be at least 1' });

    const nextStatus = req.body.status !== undefined ? req.body.status : product.status;
    const nextEfdaNum = req.body.efdaRegistrationNumber !== undefined ? req.body.efdaRegistrationNumber : product.efdaRegistrationNumber;
    const nextEfdaExp = req.body.efdaExpiryDate !== undefined ? req.body.efdaExpiryDate : product.efdaExpiryDate;

    if (nextStatus === 'active') {
      const activationErr = checkActivationEligibility({
        wholesaler: req.wholesaler,
        wholesalePrice: nextPrice,
        efdaRegistrationNumber: nextEfdaNum,
        efdaExpiryDate: nextEfdaExp,
        medicine: product.medicineId
      });
      if (activationErr) {
        return res.status(400).json({ error: activationErr });
      }
    }

    if (req.body.packaging) {
      const sellingUnit = (req.body.packaging.sellingUnit || req.body.unitOfMeasurement || product.unitOfMeasurement).trim();
      if (sellingUnit !== product.unitOfMeasurement) {
        const dup = await WholesaleProduct.findOne({
          _id: { $ne: product._id },
          wholesalerId: req.wholesaler._id,
          medicineId: product.medicineId._id,
          unitOfMeasurement: sellingUnit
        }).lean();
        if (dup) {
          return res.status(409).json({ error: `Pack size (${sellingUnit}) already exists for this medicine` });
        }
      }
      product.unitOfMeasurement = sellingUnit;
      product.packaging = {
        baseUnit: req.body.packaging.baseUnit || product.packaging?.baseUnit || 'Tablet',
        levels: Array.isArray(req.body.packaging.levels) ? req.body.packaging.levels : [],
        sellingUnit,
        packSummary: buildPackSummary({ ...req.body.packaging, sellingUnit }, sellingUnit)
      };
    } else if (req.body.unitOfMeasurement) {
      product.unitOfMeasurement = req.body.unitOfMeasurement;
    }

    const allowed = [
      'sku',
      'barcode',
      'brandName',
      'wholesaleCategory',
      'description',
      'images',
      'coldChain',
      'vatExempt',
      'efdaRegistrationNumber',
      'efdaExpiryDate',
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
      .populate('medicineId', 'name genericName category manufacturer dosageForm strength schedule controlled')
      .lean();
    res.json({ product: populated });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update wholesale product' });
  }
});

// Bulk activate / deactivate / archive
router.patch('/products/bulk-status', checkPermission('wholesaler_catalog', 'update'), async (req, res) => {
  try {
    const { productIds, status } = req.body;
    if (!Array.isArray(productIds) || !['active', 'inactive', 'archived'].includes(status)) {
      return res.status(400).json({ error: 'productIds array and valid status are required' });
    }
    const products = await WholesaleProduct.find({
      _id: { $in: productIds },
      wholesalerId: req.wholesaler._id
    }).populate('medicineId');

    let updated = 0;
    const errors = [];
    for (const p of products) {
      if (status === 'active') {
        const err = checkActivationEligibility({
          wholesaler: req.wholesaler,
          wholesalePrice: p.wholesalePrice,
          efdaRegistrationNumber: p.efdaRegistrationNumber,
          efdaExpiryDate: p.efdaExpiryDate,
          medicine: p.medicineId
        });
        if (err) {
          errors.push(`${p.sku}: ${err}`);
          continue;
        }
      }
      p.status = status;
      await p.save();
      updated++;
    }
    res.json({ updated, errors });
  } catch (error) {
    res.status(500).json({ error: 'Bulk status update failed' });
  }
});

// Archive (or hard-delete only when no orders exist)
router.delete('/products/:id', checkPermission('wholesaler_catalog', 'delete'), async (req, res) => {
  try {
    const product = await WholesaleProduct.findOne({
      _id: req.params.id,
      wholesalerId: req.wholesaler._id
    });
    if (!product) {
      return res.status(404).json({ error: 'Wholesale product not found' });
    }
    const hasOrders = await WholesaleOrder.exists({ 'items.wholesaleProductId': product._id });
    if (hasOrders || req.query.hard !== 'true') {
      product.status = 'archived';
      await product.save();
      return res.json({
        message: hasOrders ? 'Product has orders and was archived instead of deleted' : 'Product archived',
        archived: true,
        product
      });
    }
    await WholesalePricingRule.deleteMany({ wholesaleProductId: product._id });
    await product.deleteOne();
    res.json({ message: 'Product deleted', deleted: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to archive/delete product' });
  }
});

// Import preview: validate rows before importing
router.post('/products/import-preview', checkPermission('wholesaler_catalog', 'create'), async (req, res) => {
  try {
    const { rows } = req.body;
    if (!Array.isArray(rows)) {
      return res.status(400).json({ error: 'rows array is required' });
    }
    const validRows = [];
    const invalidRows = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2; // Excel row number (header = 1)
      const reasons = [];

      const medName = String(row.medicineName || row.Medicine || '').trim();
      const sku = String(row.sku || row.SKU || '').trim();
      const price = Number(row.wholesalePrice ?? row.Price);
      const moq = Number(row.moq ?? row.MOQ ?? 1);
      const unit = String(row.unitOfMeasurement || row.Unit || 'Box').trim();

      if (!medName) reasons.push('Missing Medicine name');
      if (!sku) reasons.push('Missing SKU');
      if (!Number.isFinite(price) || price <= 0) reasons.push('Price must be above 0');
      if (!Number.isFinite(moq) || moq < 1) reasons.push('MOQ must be at least 1');

      let med = null;
      if (medName) {
        med = await Medicine.findOne({
          name: new RegExp(`^${medName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
        }).lean();
        if (!med) reasons.push(`Medicine "${medName}" not found in shared catalog`);
      }

      if (med) {
        const dup = await WholesaleProduct.findOne({
          wholesalerId: req.wholesaler._id,
          $or: [
            { medicineId: med._id, unitOfMeasurement: unit },
            ...(sku ? [{ sku }] : [])
          ]
        }).lean();
        if (dup) reasons.push('Duplicate SKU or medicine + pack unit already in catalog');
      }

      if (reasons.length > 0) {
        invalidRows.push({ rowNumber: rowNum, ...row, errors: reasons.join('; ') });
      } else {
        validRows.push({
          rowNumber: rowNum,
          medicineId: med._id,
          medicineName: med.name,
          sku,
          barcode: String(row.barcode || row.Barcode || '').trim(),
          unitOfMeasurement: unit,
          wholesalePrice: price,
          moq,
          efdaRegistrationNumber: String(row.efdaRegistrationNumber || row.EFDA || '').trim(),
          efdaExpiryDate: row.efdaExpiryDate || row.EFDAExpiry || null
        });
      }
    }

    res.json({ validRows, invalidRows });
  } catch (error) {
    res.status(500).json({ error: 'Import validation failed' });
  }
});

// Bulk import validated rows
router.post('/products/bulk-import', checkPermission('wholesaler_catalog', 'create'), async (req, res) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'items array is required' });
    }
    let created = 0;
    let skipped = 0;
    const errors = [];

    for (const item of items) {
      try {
        const med = await Medicine.findById(item.medicineId).lean();
        if (!med || !item.sku || Number(item.wholesalePrice) <= 0 || Number(item.moq || 1) < 1) {
          skipped++;
          continue;
        }
        const unit = item.unitOfMeasurement || 'Box';
        const exists = await WholesaleProduct.findOne({
          wholesalerId: req.wholesaler._id,
          $or: [{ medicineId: med._id, unitOfMeasurement: unit }, { sku: String(item.sku).trim() }]
        }).lean();
        if (exists) {
          skipped++;
          continue;
        }
        await WholesaleProduct.create({
          wholesalerId: req.wholesaler._id,
          medicineId: med._id,
          sku: String(item.sku).trim(),
          barcode: item.barcode || '',
          brandName: med.name,
          unitOfMeasurement: unit,
          packaging: { baseUnit: med.dosageForm || 'Unit', levels: [], sellingUnit: unit, packSummary: unit },
          wholesalePrice: Number(item.wholesalePrice),
          moq: Number(item.moq || 1),
          efdaRegistrationNumber: item.efdaRegistrationNumber || '',
          efdaExpiryDate: item.efdaExpiryDate || null,
          status: 'inactive'
        });
        created++;
      } catch (err) {
        skipped++;
        errors.push(err.message);
      }
    }
    res.json({ created, skipped, errors });
  } catch (error) {
    res.status(500).json({ error: 'Bulk import failed' });
  }
});

// Pricing Rules CRUD & Tier Replacement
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
      .populate('wholesaleCustomerId', 'pharmacyName')
      .sort({ minQty: 1, createdAt: -1 })
      .lean();
    res.json({ rules });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch pricing rules' });
  }
});

router.put('/pricing-rules/bulk-tiers/:productId', checkPermission('wholesaler_pricing', 'update'), async (req, res) => {
  try {
    const { tiers } = req.body;
    const product = await WholesaleProduct.findOne({
      _id: req.params.productId,
      wholesalerId: req.wholesaler._id
    }).lean();
    if (!product) return res.status(404).json({ error: 'Product not found' });

    const check = validateBulkTiers(tiers || []);
    if (!check.valid) return res.status(400).json({ error: check.error });

    await WholesalePricingRule.deleteMany({
      wholesalerId: req.wholesaler._id,
      wholesaleProductId: product._id,
      ruleType: 'bulk_tier'
    });

    const created = check.sorted?.length
      ? await WholesalePricingRule.insertMany(
          check.sorted.map((t) => ({
            wholesalerId: req.wholesaler._id,
            wholesaleProductId: product._id,
            ruleType: 'bulk_tier',
            label: `${t.minQty}${t.maxQty ? `-${t.maxQty}` : '+'} tier`,
            minQty: t.minQty,
            maxQty: t.maxQty,
            unitPrice: t.unitPrice,
            isActive: true
          }))
        )
      : [];

    res.json({ tiers: created });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save quantity tiers' });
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
      if (!product) return res.status(404).json({ error: 'Wholesale product not found' });

      if (req.body.validFrom && req.body.validTo && new Date(req.body.validTo) <= new Date(req.body.validFrom)) {
        return res.status(400).json({ error: '"Valid to" date must come after "Valid from" date' });
      }

      if (req.body.ruleType === 'bulk_tier') {
        const existingTiers = await WholesalePricingRule.find({
          wholesalerId: req.wholesaler._id,
          wholesaleProductId: product._id,
          ruleType: 'bulk_tier',
          isActive: true
        }).lean();
        const check = validateBulkTiers([
          ...existingTiers,
          { minQty: req.body.minQty || 1, maxQty: req.body.maxQty || null, unitPrice: req.body.unitPrice }
        ]);
        if (!check.valid) return res.status(400).json({ error: check.error });
      }

      const rule = await WholesalePricingRule.create({
        wholesalerId: req.wholesaler._id,
        wholesaleProductId: product._id,
        ruleType: req.body.ruleType,
        wholesaleCustomerId: req.body.wholesaleCustomerId || null,
        customerGroup: req.body.customerGroup || '',
        label: req.body.label || '',
        minQty: Number(req.body.minQty || 1),
        maxQty: req.body.maxQty ? Number(req.body.maxQty) : null,
        unitPrice: req.body.unitPrice !== undefined && req.body.unitPrice !== '' ? Number(req.body.unitPrice) : null,
        discountPercent: Number(req.body.discountPercent || 0),
        discountAmount: Number(req.body.discountAmount || 0),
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
    const { wholesaleProductId, quantity, wholesaleCustomerId, customerGroup } = req.body;
    const product = await WholesaleProduct.findOne({
      _id: wholesaleProductId,
      wholesalerId: req.wholesaler._id
    }).lean();
    if (!product) return res.status(404).json({ error: 'Product not found' });

    let resolvedGroup = customerGroup || null;
    if (wholesaleCustomerId && !resolvedGroup) {
      const cust = await WholesaleCustomer.findById(wholesaleCustomerId).select('region').lean();
      if (cust) resolvedGroup = cust.region || null;
    }

    const result = await calculateWholesaleUnitPrice({
      wholesalerId: req.wholesaler._id,
      wholesaleProduct: product,
      quantity: Number(quantity || 1),
      wholesaleCustomerId: wholesaleCustomerId || null,
      customerGroup: resolvedGroup
    });
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to preview price' });
  }
});

module.exports = router;
