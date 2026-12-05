const express = require('express');
const router = express.Router();
const PublicItem = require('../models/PublicItem');
const Medicine = require('../models/Medicine');
const Product = require('../models/Product');
const Category = require('../models/Category');
const authenticate = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');

const DEFAULT_PUBLIC_ITEMS = [
  // Shop by Category
  {
    section: 'category',
    name: 'Personal Care',
    description: 'Daily hygiene, skin care, and wellness essentials.',
    image: '/assets/images/prod-skincare.jpg',
    sortOrder: 1,
  },
  {
    section: 'category',
    name: 'Diabetic Care',
    description: 'Blood glucose monitors, test strips, and daily support.',
    image: '/assets/images/prod-drops.jpg',
    sortOrder: 2,
  },
  {
    section: 'category',
    name: 'Supplement',
    description: 'Vitamins, minerals, and nutritional supplements.',
    image: '/assets/images/prod-supplement.jpg',
    sortOrder: 3,
  },
  {
    section: 'category',
    name: 'Devices',
    description: 'Thermometers, blood pressure monitors, and medical tools.',
    image: '/assets/images/prod-bottle.jpg',
    sortOrder: 4,
  },
  {
    section: 'category',
    name: 'Baby Care',
    description: 'Gentle skincare, formulas, and infant health essentials.',
    image: '/assets/images/prod-tablets.jpg',
    sortOrder: 5,
  },
  {
    section: 'category',
    name: 'Hair Care',
    description: 'Nourishing shampoos, serums, and scalp treatments.',
    image: '/assets/images/prod-skincare.jpg',
    sortOrder: 6,
  },

  // Today's Best Deals
  {
    section: 'deal',
    name: 'Alcohol Fyncol Bottle Infusion 100 mg',
    description: 'Antiseptic topical solution for fast wound cleansing and first aid.',
    price: 149.0,
    originalPrice: 165.0,
    discount: 'Save 10%',
    image: '/assets/images/prod-bottle.jpg',
    quantity: '100 mg',
    sortOrder: 1,
  },
  {
    section: 'deal',
    name: 'Oxyski Defence Blue Tube 50ml',
    description: 'Soothing dermatological gel formulated for daily skin protection.',
    price: 89.0,
    image: '/assets/images/prod-drops.jpg',
    quantity: '50 ml',
    sortOrder: 2,
  },
  {
    section: 'deal',
    name: 'Nynopride Halfix Fertility Supplement',
    description: 'Balanced micronutrient formula supporting reproductive wellness.',
    price: 1098.0,
    image: '/assets/images/prod-supplement.jpg',
    quantity: '60 capsules',
    sortOrder: 3,
  },
  {
    section: 'deal',
    name: 'Prenatal Vitamin Support 100ml',
    description: 'Essential prenatal vitamins and folic acid for maternal health.',
    price: 1020.0,
    originalPrice: 1200.0,
    discount: 'Save 15%',
    image: '/assets/images/prod-tablets.jpg',
    quantity: '100 ml',
    sortOrder: 4,
  },

  // Recent Products
  {
    section: 'recent',
    name: 'Alcohol Fyncol Bottle Infusion 100 mg',
    description: 'Medical-grade antiseptic solution suitable for clinic and home care.',
    price: 149.0,
    originalPrice: 165.0,
    discount: 'Save 10%',
    image: '/assets/images/prod-bottle.jpg',
    quantity: '100 mg',
    sortOrder: 1,
  },
  {
    section: 'recent',
    name: 'Omega-3 Daily Capsules',
    description: 'High-purity fish oil capsules supporting heart and joint health.',
    price: 1150.0,
    originalPrice: 1289.0,
    image: '/assets/images/capsules-blue.jpg',
    quantity: '100 mg',
    sortOrder: 2,
  },
  {
    section: 'recent',
    name: 'Omega-2 Free Oil 100 ml',
    description: 'Cold-pressed essential fatty acid supplement for daily vitality.',
    price: 1098.0,
    image: '/assets/images/prod-supplement.jpg',
    quantity: '100 ml',
    sortOrder: 3,
  },
  {
    section: 'recent',
    name: 'Vitamin D3 Chewable Tablets',
    description: 'Supports strong bones, teeth, and immune system function.',
    price: 1020.0,
    originalPrice: 1200.0,
    image: '/assets/images/prod-tablets.jpg',
    quantity: '100 mg',
    sortOrder: 4,
  },
];

async function ensureDefaultPublicItems() {
  const count = await PublicItem.countDocuments();
  if (count === 0) {
    await PublicItem.insertMany(DEFAULT_PUBLIC_ITEMS);
  }
}

// Public endpoint: fetch active items grouped by section
router.get('/', async (req, res) => {
  try {
    await ensureDefaultPublicItems();
    const items = await PublicItem.find({ isActive: true })
      .sort({ sortOrder: 1, createdAt: 1 })
      .lean();

    res.json({
      categories: items.filter((i) => i.section === 'category'),
      deals: items.filter((i) => i.section === 'deal'),
      recent: items.filter((i) => i.section === 'recent'),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Public endpoint: search medicines and products from database
router.get('/search', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    const category = String(req.query.category || '').trim();

    const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = q ? new RegExp(escapeRegex(q), 'i') : null;

    const medQuery = {};
    const prodQuery = {};

    if (category && category !== 'all') {
      medQuery.category = category;
      prodQuery.category = category;
    }

    if (regex) {
      medQuery.$or = [
        { name: regex },
        { genericName: regex },
        { category: regex },
      ];
      prodQuery.$or = [
        { name: regex },
        { category: regex },
      ];
    }

    const [medicines, products, categories] = await Promise.all([
      Medicine.find(medQuery)
        .select('name genericName category dosageForm strength unitPrice stockQty reorderLevel status')
        .sort({ name: 1 })
        .limit(20)
        .lean(),
      Product.find(prodQuery)
        .select('name category unit unitPrice currentStock minStock status')
        .sort({ name: 1 })
        .limit(20)
        .lean(),
      Category.find({ isActive: true }).select('name type').sort({ name: 1 }).lean(),
    ]);

    const results = [
      ...medicines.map((m) => ({
        id: m._id,
        type: 'medicine',
        name: m.name,
        subtitle: [m.genericName, m.dosageForm, m.strength].filter(Boolean).join(' • '),
        category: m.category,
        price: Number(m.unitPrice) || 0,
        stock: Number(m.stockQty) || 0,
        inStock: (Number(m.stockQty) || 0) > 0,
      })),
      ...products.map((p) => ({
        id: p._id,
        type: 'product',
        name: p.name,
        subtitle: p.unit || 'Product',
        category: p.category,
        price: Number(p.unitPrice) || 0,
        stock: Number(p.currentStock) || 0,
        inStock: (Number(p.currentStock) || 0) > 0,
      })),
    ];

    res.json({
      results,
      categories: categories.map((c) => c.name),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Admin endpoint: fetch all items (including inactive)
router.get('/admin', authenticate, requireRole('admin'), async (req, res) => {
  try {
    await ensureDefaultPublicItems();
    const items = await PublicItem.find()
      .sort({ section: 1, sortOrder: 1, createdAt: 1 })
      .lean();
    res.json({ items });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Admin endpoint: create item
router.post('/', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const {
      section,
      name,
      description = '',
      image,
      price = 0,
      originalPrice,
      discount = '',
      quantity = '',
      sortOrder = 0,
      isActive = true,
    } = req.body;

    if (!['category', 'deal', 'recent'].includes(section)) {
      return res.status(400).json({ message: 'Invalid section' });
    }
    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: 'Name is required' });
    }
    if (!image || !String(image).trim()) {
      return res.status(400).json({ message: 'Image is required' });
    }

    const item = new PublicItem({
      section,
      name: String(name).trim(),
      description: String(description || '').trim(),
      image: String(image).trim(),
      price: Number(price) || 0,
      originalPrice: originalPrice !== undefined && originalPrice !== '' && originalPrice !== null
        ? Number(originalPrice)
        : undefined,
      discount: String(discount || '').trim(),
      quantity: String(quantity || '').trim(),
      sortOrder: Number(sortOrder) || 0,
      isActive: Boolean(isActive),
    });

    await item.save();
    res.status(201).json(item);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Admin endpoint: update item
router.put('/:id', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const updates = {};
    const fields = ['section', 'name', 'description', 'image', 'discount', 'quantity', 'isActive'];
    for (const f of fields) {
      if (req.body[f] !== undefined) {
        updates[f] = typeof req.body[f] === 'string' ? req.body[f].trim() : req.body[f];
      }
    }
    if (req.body.price !== undefined) {
      updates.price = Number(req.body.price) || 0;
    }
    if (req.body.originalPrice !== undefined) {
      updates.originalPrice =
        req.body.originalPrice === '' || req.body.originalPrice === null
          ? undefined
          : Number(req.body.originalPrice);
    }
    if (req.body.sortOrder !== undefined) {
      updates.sortOrder = Number(req.body.sortOrder) || 0;
    }

    const item = await PublicItem.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }
    res.json(item);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Admin endpoint: delete item
router.delete('/:id', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const item = await PublicItem.findByIdAndDelete(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }
    res.json({ message: 'Item deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;

