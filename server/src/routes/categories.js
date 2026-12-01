const express = require('express');
const router = express.Router();
const Category = require('../models/Category');
const Medicine = require('../models/Medicine');
const Product = require('../models/Product');
const authenticate = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');

const DEFAULT_MEDICINE_CATEGORIES = [
  'Analgesics',
  'Antibiotics',
  'Antidiabetics',
  'Statins',
  'Antacids',
  'Antihistamines',
  'NSAIDs',
  'Vitamins',
  'Vitamins & Supplements',
  'Antihypertensives',
  'Bronchodilators',
  'Cardiovascular',
  'Gastrointestinal',
  'Dermatology',
  'Respiratory',
  'Neurology',
];

const DEFAULT_PRODUCT_CATEGORIES = [
  'Medical Supplies',
  'Personal Care & Hygiene',
  'Cosmetics & Beauty',
  'Baby Care',
];

async function ensureDefaultCategories() {
  const count = await Category.countDocuments();
  if (count > 0) return;

  const [existingMedCats, existingProdCats] = await Promise.all([
    Medicine.distinct('category'),
    Product.distinct('category'),
  ]);

  const medNames = Array.from(
    new Set([...DEFAULT_MEDICINE_CATEGORIES, ...existingMedCats].map((c) => String(c || '').trim()).filter(Boolean))
  );
  const prodNames = Array.from(
    new Set([...DEFAULT_PRODUCT_CATEGORIES, ...existingProdCats].map((c) => String(c || '').trim()).filter(Boolean))
  );

  const docs = [
    ...medNames.map((name) => ({ name, type: 'medicine', isActive: true })),
    ...prodNames.map((name) => ({ name, type: 'non-medicine', isActive: true })),
  ];

  if (docs.length > 0) {
    await Category.insertMany(docs, { ordered: false }).catch(() => {});
  }
}

// Get all active categories (optionally filtered by ?type=medicine|non-medicine)
router.get('/', authenticate, async (req, res) => {
  try {
    await ensureDefaultCategories();

    const { type, includeInactive } = req.query;
    const query = {};
    if (type && ['medicine', 'non-medicine'].includes(type)) {
      query.type = type;
    }
    if (includeInactive !== 'true') {
      query.isActive = true;
    }

    const categories = await Category.find(query).sort({ name: 1 }).lean();
    res.json({ categories });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create category
router.post('/', authenticate, checkPermission('inventory', 'create'), async (req, res) => {
  try {
    const { name, type = 'medicine', description = '' } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: 'Category name is required' });
    }
    if (!['medicine', 'non-medicine'].includes(type)) {
      return res.status(400).json({ message: 'Type must be medicine or non-medicine' });
    }

    const category = new Category({
      name: String(name).trim(),
      type,
      description: String(description || '').trim(),
    });
    await category.save();
    res.status(201).json(category);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Category already exists for this type' });
    }
    res.status(400).json({ message: error.message });
  }
});

// Update category
router.put('/:id', authenticate, checkPermission('inventory', 'update'), async (req, res) => {
  try {
    const updates = {};
    if (req.body.name !== undefined) updates.name = String(req.body.name).trim();
    if (req.body.description !== undefined) updates.description = String(req.body.description).trim();
    if (req.body.isActive !== undefined) updates.isActive = Boolean(req.body.isActive);

    const category = await Category.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }
    res.json(category);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Delete category
router.delete('/:id', authenticate, checkPermission('inventory', 'delete'), async (req, res) => {
  try {
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }
    res.json({ message: 'Category deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;

