const express = require('express');
const router = express.Router();
const Medicine = require('../models/Medicine');
const Product = require('../models/Product');
const Batch = require('../models/Batch');
const Order = require('../models/Order');
const PurchaseOrder = require('../models/PurchaseOrder');
const Supplier = require('../models/Supplier');
const Customer = require('../models/Customer');
const Prescription = require('../models/Prescription');
const Expense = require('../models/Expense');
const Settings = require('../models/Settings');
const Category = require('../models/Category');
const StockMovement = require('../models/StockMovement');
const authenticate = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const { logAudit } = require('../utils/auditLogger');

// Export full non-destructive database snapshot (admin only)
router.get('/export', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const [
      medicines,
      products,
      batches,
      orders,
      purchaseOrders,
      suppliers,
      customers,
      prescriptions,
      expenses,
      settings,
      categories,
      stockMovements,
    ] = await Promise.all([
      Medicine.find({}).lean(),
      Product.find({}).lean(),
      Batch.find({}).lean(),
      Order.find({}).lean(),
      PurchaseOrder.find({}).lean(),
      Supplier.find({}).lean(),
      Customer.find({}).lean(),
      Prescription.find({}).lean(),
      Expense.find({}).lean(),
      Settings.find({}).lean(),
      Category.find({}).lean(),
      StockMovement.find({}).lean(),
    ]);

    await logAudit({ req, action: 'export', entity: 'Backup', changes: { after: { medicines: medicines.length, orders: orders.length } } });

    res.json({
      exportedAt: new Date().toISOString(),
      version: '1.0',
      collections: {
        medicines,
        products,
        batches,
        orders,
        purchaseOrders,
        suppliers,
        customers,
        prescriptions,
        expenses,
        settings,
        categories,
        stockMovements,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Safe non-destructive restore (inserts missing records by _id without overwriting existing records)
router.post('/restore', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const collections = req.body?.collections;
    if (!collections || typeof collections !== 'object') {
      return res.status(400).json({ message: 'Valid backup collections payload is required' });
    }

    const modelMap = {
      medicines: Medicine,
      products: Product,
      batches: Batch,
      orders: Order,
      purchaseOrders: PurchaseOrder,
      suppliers: Supplier,
      customers: Customer,
      prescriptions: Prescription,
      expenses: Expense,
      categories: Category,
      stockMovements: StockMovement,
    };

    const insertedCounts = {};
    for (const [key, Model] of Object.entries(modelMap)) {
      const docs = collections[key];
      if (!Array.isArray(docs) || docs.length === 0) {
        insertedCounts[key] = 0;
        continue;
      }
      const validDocs = docs.filter((d) => d && d._id);
      const ids = validDocs.map((d) => d._id);
      const existing = await Model.find({ _id: { $in: ids } }).select('_id').lean();
      const existingIds = new Set(existing.map((e) => String(e._id)));
      const missing = validDocs.filter((d) => !existingIds.has(String(d._id)));
      if (missing.length > 0) {
        const inserted = await Model.insertMany(missing, { ordered: false });
        insertedCounts[key] = inserted.length;
      } else {
        insertedCounts[key] = 0;
      }
    }

    await logAudit({ req, action: 'import', entity: 'Backup', changes: { after: insertedCounts } });
    res.json({ message: 'Non-destructive restore completed', insertedCounts });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;

