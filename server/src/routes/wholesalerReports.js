const express = require('express');
const mongoose = require('mongoose');
const WholesaleOrder = require('../models/WholesaleOrder');
const WholesaleProduct = require('../models/WholesaleProduct');
const WholesaleBatch = require('../models/WholesaleBatch');
const WholesaleStockMovement = require('../models/WholesaleStockMovement');
const WholesalePurchaseOrder = require('../models/WholesalePurchaseOrder');
const WholesaleSupplier = require('../models/WholesaleSupplier');
const WholesaleInvoice = require('../models/WholesaleInvoice');
const WholesaleReturn = require('../models/WholesaleReturn');
const WholesaleDelivery = require('../models/WholesaleDelivery');
const authMiddleware = require('../middleware/auth');
const { checkPermission, requireWholesaler } = require('../middleware/rbac');

const router = express.Router();

router.use(authMiddleware, requireWholesaler({ requireApproved: true }), checkPermission('wholesaler_reports', 'read'));

router.get('/:reportType', async (req, res) => {
  try {
    const wholesalerId = new mongoose.Types.ObjectId(req.wholesaler._id);
    const { reportType } = req.params;
    const { startDate, endDate, productId, customerId } = req.query;

    const dateMatch = {};
    if (startDate) dateMatch.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      dateMatch.$lte = end;
    }
    const createdAtFilter = Object.keys(dateMatch).length ? { createdAt: dateMatch } : {};

    switch (reportType) {
      case 'daily-sales': {
        const rows = await WholesaleOrder.aggregate([
          {
            $match: {
              wholesalerId,
              status: { $nin: ['CANCELLED', 'REJECTED'] },
              ...createdAtFilter,
              ...(customerId ? { wholesaleCustomerId: new mongoose.Types.ObjectId(customerId) } : {})
            }
          },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
              orders: { $sum: 1 },
              subtotal: { $sum: '$subtotal' },
              taxTotal: { $sum: '$taxTotal' },
              totalSales: { $sum: '$totalAmount' }
            }
          },
          { $sort: { _id: -1 } }
        ]);
        return res.json({ reportType, rows });
      }

      case 'monthly-sales': {
        const rows = await WholesaleOrder.aggregate([
          { $match: { wholesalerId, status: { $nin: ['CANCELLED', 'REJECTED'] }, ...createdAtFilter } },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
              orders: { $sum: 1 },
              subtotal: { $sum: '$subtotal' },
              taxTotal: { $sum: '$taxTotal' },
              totalSales: { $sum: '$totalAmount' }
            }
          },
          { $sort: { _id: -1 } }
        ]);
        return res.json({ reportType, rows });
      }

      case 'product-sales': {
        const rows = await WholesaleOrder.aggregate([
          { $match: { wholesalerId, status: { $nin: ['CANCELLED', 'REJECTED'] }, ...createdAtFilter } },
          { $unwind: '$items' },
          ...(productId ? [{ $match: { 'items.wholesaleProductId': new mongoose.Types.ObjectId(productId) } }] : []),
          {
            $group: {
              _id: '$items.wholesaleProductId',
              medicineName: { $first: '$items.medicineName' },
              sku: { $first: '$items.sku' },
              unitsSold: { $sum: '$items.quantity' },
              revenue: { $sum: '$items.lineTotal' }
            }
          },
          { $sort: { revenue: -1 } }
        ]);
        return res.json({ reportType, rows });
      }

      case 'customer-purchases': {
        const rows = await WholesaleOrder.aggregate([
          {
            $match: {
              wholesalerId,
              status: { $nin: ['CANCELLED', 'REJECTED'] },
              ...createdAtFilter,
              ...(customerId ? { wholesaleCustomerId: new mongoose.Types.ObjectId(customerId) } : {})
            }
          },
          {
            $group: {
              _id: '$wholesaleCustomerId',
              pharmacyName: { $first: '$pharmacyName' },
              orderCount: { $sum: 1 },
              totalSpent: { $sum: '$totalAmount' },
              paidAmount: { $sum: '$paidAmount' }
            }
          },
          { $sort: { totalSpent: -1 } }
        ]);
        return res.json({ reportType, rows });
      }

      case 'inventory': {
        const rows = await WholesaleProduct.find({ wholesalerId, status: { $ne: 'archived' } })
          .populate('medicineId', 'name genericName category manufacturer strength')
          .lean();
        return res.json({ reportType, rows });
      }

      case 'stock-movements': {
        const rows = await WholesaleStockMovement.find({
          wholesalerId,
          ...createdAtFilter,
          ...(productId ? { wholesaleProductId: productId } : {})
        })
          .populate('warehouseId', 'name')
          .populate({ path: 'wholesaleProductId', select: 'sku medicineId', populate: { path: 'medicineId', select: 'name' } })
          .sort({ createdAt: -1 })
          .limit(300)
          .lean();
        return res.json({ reportType, rows });
      }

      case 'expiry': {
        const cutoff = new Date(Date.now() + (req.wholesaler.settings?.expiryAlertDays || 90) * 86400000);
        const rows = await WholesaleBatch.find({
          wholesalerId,
          availableQty: { $gt: 0 },
          expiryDate: { $lte: cutoff }
        })
          .populate('medicineId', 'name')
          .populate('warehouseId', 'name')
          .sort({ expiryDate: 1 })
          .lean();
        return res.json({ reportType, rows });
      }

      case 'low-stock': {
        const threshold = req.wholesaler.settings?.lowStockThreshold || 20;
        const rows = await WholesaleProduct.find({
          wholesalerId,
          status: 'active',
          availableQty: { $lte: threshold }
        })
          .populate('medicineId', 'name genericName category')
          .sort({ availableQty: 1 })
          .lean();
        return res.json({ reportType, rows });
      }

      case 'purchases': {
        const rows = await WholesalePurchaseOrder.find({ wholesalerId, ...createdAtFilter })
          .populate('supplierId', 'name')
          .sort({ createdAt: -1 })
          .lean();
        return res.json({ reportType, rows });
      }

      case 'suppliers': {
        const rows = await WholesaleSupplier.find({ wholesalerId }).sort({ name: 1 }).lean();
        return res.json({ reportType, rows });
      }

      case 'outstanding-payments': {
        const rows = await WholesaleInvoice.find({
          wholesalerId,
          status: { $in: ['UNPAID', 'PARTIALLY_PAID', 'OVERDUE'] }
        })
          .sort({ dueDate: 1 })
          .lean();
        return res.json({ reportType, rows });
      }

      case 'profit-loss': {
        const [salesAgg, purchasesAgg, returnsAgg] = await Promise.all([
          WholesaleOrder.aggregate([
            { $match: { wholesalerId, status: { $nin: ['CANCELLED', 'REJECTED'] }, ...createdAtFilter } },
            { $group: { _id: null, revenue: { $sum: '$subtotal' }, tax: { $sum: '$taxTotal' }, total: { $sum: '$totalAmount' } } }
          ]),
          WholesalePurchaseOrder.aggregate([
            { $match: { wholesalerId, status: { $ne: 'CANCELLED' }, ...createdAtFilter } },
            { $group: { _id: null, cost: { $sum: '$totalAmount' } } }
          ]),
          WholesaleReturn.aggregate([
            { $match: { wholesalerId, status: 'COMPLETED', ...createdAtFilter } },
            { $group: { _id: null, returnsTotal: { $sum: '$totalReturnAmount' } } }
          ])
        ]);
        const revenue = salesAgg[0]?.revenue || 0;
        const purchasesCost = purchasesAgg[0]?.cost || 0;
        const returnsTotal = returnsAgg[0]?.returnsTotal || 0;
        const netProfit = Number((revenue - purchasesCost - returnsTotal).toFixed(2));
        return res.json({
          reportType,
          rows: [{ revenue, purchasesCost, returnsTotal, netProfit }]
        });
      }

      case 'returns': {
        const rows = await WholesaleReturn.find({ wholesalerId, ...createdAtFilter })
          .populate('wholesaleOrderId', 'orderNumber pharmacyName')
          .sort({ createdAt: -1 })
          .lean();
        return res.json({ reportType, rows });
      }

      case 'delivery-performance': {
        const rows = await WholesaleDelivery.aggregate([
          { $match: { wholesalerId, ...createdAtFilter } },
          { $group: { _id: '$status', count: { $sum: 1 } } }
        ]);
        return res.json({ reportType, rows });
      }

      default:
        return res.status(400).json({ error: `Unknown report type: ${reportType}` });
    }
  } catch (error) {
    console.error('Wholesaler report error:', error);
    res.status(500).json({ error: 'Failed to generate report' });
  }
});

module.exports = router;

