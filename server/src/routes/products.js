const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const authenticate = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');

// Get all products
router.get('/', authenticate, checkPermission('inventory', 'read'), async (req, res) => {
  try {
    const { category, status, search, page = 1, limit = 50 } = req.query;
    
    const query = {};
    if (category) query.category = category;
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } }
      ];
    }

    const products = await Product.find(query)
      .sort({ name: 1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Product.countDocuments(query);

    res.json({
      products,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      total: count
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

async function generateNextProductSku() {
  const count = await Product.countDocuments();
  let seq = count + 1;
  let sku = `PRD-${String(seq).padStart(4, '0')}`;
  while (await Product.exists({ sku })) {
    seq += 1;
    sku = `PRD-${String(seq).padStart(4, '0')}`;
  }
  return { sku };
}

// Get next auto-generated product SKU
router.get('/next-codes', authenticate, checkPermission('inventory', 'read'), async (req, res) => {
  try {
    const codes = await generateNextProductSku();
    res.json(codes);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get product by ID
router.get('/:id', authenticate, checkPermission('inventory', 'read'), async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create product
router.post('/', authenticate, checkPermission('inventory', 'create'), async (req, res) => {
  try {
    const payload = { ...req.body };
    if (!payload.sku || !String(payload.sku).trim()) {
      const { sku } = await generateNextProductSku();
      payload.sku = sku;
    }
    const product = new Product(payload);
    const newProduct = await product.save();
    res.status(201).json(newProduct);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Update product
router.put('/:id', authenticate, checkPermission('inventory', 'update'), async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Update stock
router.patch('/:id/stock', authenticate, checkPermission('inventory', 'update'), async (req, res) => {
  try {
    const { quantity, operation } = req.body; // operation: 'add' or 'subtract'
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0 || !['add', 'subtract'].includes(operation)) {
      return res.status(400).json({ message: 'Valid positive quantity and operation (add|subtract) are required' });
    }
    const product = await Product.findById(req.params.id);
    
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (operation === 'add') {
      product.currentStock += qty;
      product.lastRestocked = new Date();
    } else if (operation === 'subtract') {
      product.currentStock = Math.max(0, product.currentStock - qty);
    }

    await product.save();
    res.json(product);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Delete product
router.delete('/:id', authenticate, checkPermission('inventory', 'delete'), async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
