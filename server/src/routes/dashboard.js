const express = require('express');
const authMiddleware = require('../middleware/auth');
const Medicine = require('../models/Medicine');
const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');
const Notification = require('../models/Notification');

const router = express.Router();

// Lightweight in-memory TTL cache to avoid redundant DB aggregations on rapid reloads
const CACHE_TTL_MS = 15 * 1000;
const responseCache = new Map();

async function getCached(key, fetcher) {
  const now = Date.now();
  const hit = responseCache.get(key);
  if (hit && hit.expiresAt > now) {
    return hit.value;
  }
  const value = await fetcher();
  responseCache.set(key, { value, expiresAt: now + CACHE_TTL_MS });
  return value;
}

async function fetchMetrics() {
  return getCached('dashboard:metrics', async () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59, 999);

    const sevenDaysFromNow = new Date(today);
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [orderFacets, medicineFacets, totalEmployees, notificationFacets] = await Promise.all([
      Order.aggregate([
        { $match: { status: 'completed', completedAt: { $gte: yesterday } } },
        {
          $facet: {
            today: [
              { $match: { completedAt: { $gte: today } } },
              { $group: { _id: null, revenue: { $sum: '$total' }, count: { $sum: 1 } } }
            ],
            yesterday: [
              { $match: { completedAt: { $lt: today } } },
              { $group: { _id: null, revenue: { $sum: '$total' }, count: { $sum: 1 } } }
            ]
          }
        }
      ]),
      Medicine.aggregate([
        {
          $facet: {
            lowStock: [
              {
                $match: {
                  $or: [
                    { stockQty: { $lt: 100 } },
                    { $expr: { $lt: ['$stockQty', '$reorderLevel'] } }
                  ]
                }
              },
              { $count: 'count' }
            ],
            expiringThisMonth: [
              { $match: { expiryDate: { $gte: startOfMonth, $lte: endOfMonth } } },
              { $count: 'count' }
            ],
            expiringCritical: [
              { $match: { expiryDate: { $gte: today, $lte: sevenDaysFromNow } } },
              { $count: 'count' }
            ]
          }
        }
      ]),
      User.countDocuments({ status: 'active' }),
      Notification.aggregate([
        { $match: { read: false, createdAt: { $gte: sevenDaysAgo } } },
        {
          $facet: {
            recent: [{ $count: 'count' }],
            urgent: [{ $match: { priority: 'high' } }, { $count: 'count' }]
          }
        }
      ])
    ]);

    const todayStats = orderFacets[0]?.today[0] || { revenue: 0, count: 0 };
    const yesterdayStats = orderFacets[0]?.yesterday[0] || { revenue: 0, count: 0 };

    const todayRevenue = todayStats.revenue || 0;
    const totalOrders = todayStats.count || 0;
    const avgOrderValue = totalOrders > 0 ? todayRevenue / totalOrders : 0;

    const yesterdayRevenue = yesterdayStats.revenue || 0;
    const yesterdayOrderCount = yesterdayStats.count || 0;
    const yesterdayAvgOrderValue = yesterdayOrderCount > 0 ? yesterdayRevenue / yesterdayOrderCount : 0;

    const todayRevenueChange = yesterdayRevenue > 0
      ? ((todayRevenue - yesterdayRevenue) / yesterdayRevenue) * 100
      : 0;
    const totalOrdersChange = yesterdayOrderCount > 0
      ? ((totalOrders - yesterdayOrderCount) / yesterdayOrderCount) * 100
      : 0;
    const avgOrderValueChange = yesterdayAvgOrderValue > 0
      ? ((avgOrderValue - yesterdayAvgOrderValue) / yesterdayAvgOrderValue) * 100
      : 0;

    const medStats = medicineFacets[0] || {};
    const notifStats = notificationFacets[0] || {};

    return {
      todayRevenue: todayRevenue.toFixed(2),
      todayRevenueChange: parseFloat(todayRevenueChange.toFixed(1)),
      totalOrders,
      totalOrdersChange: parseFloat(totalOrdersChange.toFixed(1)),
      avgOrderValue: avgOrderValue.toFixed(2),
      avgOrderValueChange: parseFloat(avgOrderValueChange.toFixed(1)),
      lowStockItems: medStats.lowStock?.[0]?.count || 0,
      lowStockItemsChange: 0,
      expiringThisMonth: medStats.expiringThisMonth?.[0]?.count || 0,
      expiringCritical: medStats.expiringCritical?.[0]?.count || 0,
      totalEmployees,
      recentNotifications: notifStats.recent?.[0]?.count || 0,
      urgentNotifications: notifStats.urgent?.[0]?.count || 0
    };
  });
}

async function fetchInventoryByCategory() {
  return getCached('dashboard:inventory-by-category', async () => {
    const [medAgg, prodAgg] = await Promise.all([
      Medicine.aggregate([
        { $group: { _id: '$category', units: { $sum: '$stockQty' }, items: { $sum: 1 } } }
      ]),
      Product.aggregate([
        { $group: { _id: '$category', units: { $sum: '$currentStock' }, items: { $sum: 1 } } }
      ])
    ]);

    const byCategory = {};
    for (const row of [...medAgg, ...prodAgg]) {
      const cat = String(row._id || 'Uncategorized').trim();
      if (!byCategory[cat]) {
        byCategory[cat] = { name: cat, units: 0, items: 0 };
      }
      byCategory[cat].units += Number(row.units) || 0;
      byCategory[cat].items += Number(row.items) || 0;
    }

    const categories = Object.values(byCategory)
      .sort((a, b) => b.units - a.units)
      .slice(0, 8);

    return { categories };
  });
}

async function fetchExpiryAlerts() {
  return getCached('dashboard:expiry-alerts', async () => {
    const lowStockMedicines = await Medicine.find({
      $or: [
        { stockQty: { $lt: 100 } },
        { $expr: { $lt: ['$stockQty', '$reorderLevel'] } }
      ]
    })
      .select('name stockQty reorderLevel expiryDate category')
      .sort({ stockQty: 1 })
      .limit(20)
      .lean();

    const now = Date.now();
    return lowStockMedicines.map(medicine => {
      const daysUntilExpiry = medicine.expiryDate
        ? Math.ceil((new Date(medicine.expiryDate).getTime() - now) / (1000 * 60 * 60 * 24))
        : null;

      return {
        id: medicine._id,
        medicineName: medicine.name,
        batchNo: 'N/A',
        expiryDate: medicine.expiryDate ? new Date(medicine.expiryDate).toISOString().split('T')[0] : null,
        stockQty: medicine.stockQty,
        reorderLevel: medicine.reorderLevel,
        category: medicine.category,
        daysUntilExpiry,
        alertType: medicine.stockQty < 100 ? 'low-stock' : 'reorder-level'
      };
    });
  });
}

async function fetchSalesTrend30d() {
  return getCached('dashboard:sales-trend-30d', async () => {
    const end = new Date();
    end.setUTCHours(23, 59, 59, 999);
    const start = new Date();
    start.setUTCDate(end.getUTCDate() - 29);
    start.setUTCHours(0, 0, 0, 0);

    const agg = await Order.aggregate([
      { $match: { status: 'completed', completedAt: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt', timezone: 'UTC' } },
          revenue: { $sum: '$total' },
          transactions: { $sum: 1 }
        }
      }
    ]);

    const byDate = {};
    for (const row of agg) {
      byDate[row._id] = { date: row._id, revenue: row.revenue, transactions: row.transactions };
    }

    const salesData = [];
    const cursor = new Date(start);
    while (cursor <= end) {
      const key = cursor.toISOString().split('T')[0];
      salesData.push(byDate[key] || { date: key, revenue: 0, transactions: 0 });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    return { salesData };
  });
}

// Unified dashboard summary endpoint: fetches all dashboard data in a single round-trip
router.get('/summary', authMiddleware, async (req, res) => {
  try {
    const role = req.user?.role || '';
    const canViewMetrics = ['admin', 'pharmacist'].includes(role);
    const canViewSales = ['admin', 'pharmacist', 'cashier'].includes(role);
    const canViewInventory = ['admin', 'pharmacist', 'inventory_manager'].includes(role);

    const [metrics, inventoryByCategory, expiryAlerts, salesAnalytics] = await Promise.all([
      canViewMetrics ? fetchMetrics() : Promise.resolve(null),
      canViewSales ? fetchInventoryByCategory() : Promise.resolve(null),
      canViewInventory ? fetchExpiryAlerts() : Promise.resolve(null),
      canViewSales ? fetchSalesTrend30d() : Promise.resolve(null)
    ]);

    res.set('Cache-Control', 'private, max-age=15');
    res.json({
      metrics,
      inventoryByCategory,
      expiryAlerts,
      salesAnalytics
    });
  } catch (error) {
    console.error('Dashboard summary error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/metrics', authMiddleware, async (req, res) => {
  try {
    const data = await fetchMetrics();
    res.set('Cache-Control', 'private, max-age=15');
    res.json(data);
  } catch (error) {
    console.error('Dashboard metrics error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/sales-trend', authMiddleware, (req, res) => {
  res.json([
    { date: '2026-03-27', revenue: 11200, orders: 132 },
    { date: '2026-03-28', revenue: 13400, orders: 156 },
    { date: '2026-03-29', revenue: 10800, orders: 128 },
    { date: '2026-03-30', revenue: 14200, orders: 168 },
    { date: '2026-03-31', revenue: 12900, orders: 151 },
    { date: '2026-04-01', revenue: 11500, orders: 139 },
    { date: '2026-04-02', revenue: 12450, orders: 147 }
  ]);
});

router.get('/inventory-by-category', authMiddleware, async (req, res) => {
  try {
    const data = await fetchInventoryByCategory();
    res.set('Cache-Control', 'private, max-age=15');
    res.json(data);
  } catch (error) {
    console.error('Error getting inventory by category:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/top-medicines', authMiddleware, async (req, res) => {
  try {
    const agg = await Order.aggregate([
      { $match: { status: 'completed' } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.name',
          units: { $sum: '$items.quantity' },
          revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }
        }
      },
      { $sort: { units: -1 } },
      { $limit: 5 },
      { $project: { _id: 0, name: '$_id', units: 1, revenue: 1 } }
    ]);
    res.json(agg);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/recent-sales', authMiddleware, async (req, res) => {
  try {
    // Get recent completed orders
    const orders = await Order.find({ status: 'completed' })
      .sort({ completedAt: -1 })
      .limit(10)
      .select('orderNumber customerName items total paymentMethod completedAt completedBy');

    const formattedSales = orders.map(order => ({
      id: order._id,
      invoiceNo: order.orderNumber,
      customerName: order.customerName,
      items: order.items.length,
      amount: order.total,
      paymentMethod: order.paymentMethod || 'N/A',
      timestamp: order.completedAt || order.createdAt
    }));

    res.json(formattedSales);
  } catch (error) {
    console.error('Recent sales error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/expiry-alerts', authMiddleware, async (req, res) => {
  try {
    const alerts = await fetchExpiryAlerts();
    res.set('Cache-Control', 'private, max-age=15');
    res.json(alerts);
  } catch (error) {
    console.error('Expiry alerts error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
// Commit on 2024-06-18 at 16:15
// Commit on 2024-06-1 at 18:2
// Commit on 2024-06-15 at 18:30
