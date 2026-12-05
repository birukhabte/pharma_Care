const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Medicine = require('../models/Medicine');
const Product = require('../models/Product');
const PurchaseOrder = require('../models/PurchaseOrder');
const Supplier = require('../models/Supplier');
const User = require('../models/User');
const StockMovement = require('../models/StockMovement');
const Expense = require('../models/Expense');
const AuditLog = require('../models/AuditLog');
const authenticate = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');

/**
 * Parse date range using client timezone offset (minutes, JS getTimezoneOffset convention:
 * e.g. -180 for UTC+3). Defaults to -180 (Africa/Addis_Ababa) if omitted.
 */
function parseDateRange(query) {
  const tzOffsetMin = Number.isFinite(Number(query.tzOffsetMinutes))
    ? Number(query.tzOffsetMinutes)
    : -180;
  const offsetMs = tzOffsetMin * 60 * 1000;

  const nowLocal = new Date(Date.now() - offsetMs);
  const defaultEnd = nowLocal.toISOString().split('T')[0];
  const startLocal = new Date(nowLocal);
  startLocal.setUTCDate(startLocal.getUTCDate() - 6);
  const defaultStart = startLocal.toISOString().split('T')[0];

  const startStr = query.startDate ? String(query.startDate).split('T')[0] : defaultStart;
  const endStr = query.endDate ? String(query.endDate).split('T')[0] : defaultEnd;

  const start = new Date(new Date(`${startStr}T00:00:00.000Z`).getTime() + offsetMs);
  const end = new Date(new Date(`${endStr}T23:59:59.999Z`).getTime() + offsetMs);

  // Build MongoDB $dateToString timezone string like '+03:00'
  const sign = tzOffsetMin <= 0 ? '+' : '-';
  const absMin = Math.abs(tzOffsetMin);
  const hh = String(Math.floor(absMin / 60)).padStart(2, '0');
  const mm = String(absMin % 60).padStart(2, '0');
  const tzString = `${sign}${hh}:${mm}`;

  return { start, end, startStr, endStr, tzString };
}

async function buildCostLookup() {
  const [meds, prods] = await Promise.all([
    Medicine.find({}).select('name category supplier costPrice unitPrice stockQty reorderLevel location batchNumber expiryDate').lean(),
    Product.find({}).select('name category supplier costPrice unitPrice currentStock minStock location sku').lean(),
  ]);
  const map = new Map();
  for (const m of meds) {
    const unitPrice = Number(m.unitPrice || 0);
    const costPrice = Number(m.costPrice || 0) > 0 ? Number(m.costPrice) : unitPrice * 0.7;
    map.set(String(m._id), { ...m, itemType: 'medicine', costPrice, unitPrice });
  }
  for (const p of prods) {
    const unitPrice = Number(p.unitPrice || 0);
    const costPrice = Number(p.costPrice || 0) > 0 ? Number(p.costPrice) : unitPrice * 0.7;
    map.set(String(p._id), { ...p, itemType: 'non-medicine', costPrice, unitPrice });
  }
  return { map, meds, prods };
}

function filterOrderItems(order, filters, catalogMap) {
  return (order.items || []).filter((item) => {
    const catEntry = catalogMap.get(String(item.medicineId));
    if (filters.medicineId && filters.medicineId !== 'all' && String(item.medicineId) !== String(filters.medicineId)) {
      return false;
    }
    const itemCat = item.category || catEntry?.category || '';
    if (filters.category && filters.category !== 'all' && itemCat !== filters.category) {
      return false;
    }
    const itemSup = catEntry?.supplier || '';
    if (filters.supplier && filters.supplier !== 'all' && itemSup !== filters.supplier) {
      return false;
    }
    return true;
  });
}

// Filter metadata for dropdowns
router.get('/filters', authenticate, checkPermission('reports', 'read'), async (req, res) => {
  try {
    const [meds, prods, suppliers, users] = await Promise.all([
      Medicine.find({}).select('name category supplier').sort({ name: 1 }).lean(),
      Product.find({}).select('name category supplier').sort({ name: 1 }).lean(),
      Supplier.find({}).select('name status').sort({ name: 1 }).lean(),
      User.find({}).select('fullName email role status').sort({ fullName: 1 }).lean(),
    ]);
    const categories = Array.from(
      new Set([...meds.map((m) => m.category), ...prods.map((p) => p.category)].filter(Boolean))
    ).sort();

    res.json({
      medicines: meds.map((m) => ({ id: String(m._id), name: m.name, category: m.category })),
      categories,
      suppliers: suppliers.map((s) => ({ id: String(s._id), name: s.name, status: s.status })),
      employees: users.map((u) => ({ id: String(u._id), name: u.fullName || u.email, role: u.role })),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 1. Sales Report
router.get('/sales', authenticate, checkPermission('reports', 'read'), async (req, res) => {
  try {
    const { start, end, tzString } = parseDateRange(req.query);
    const { medicineId, category, supplier, employeeId, paymentMethod, status } = req.query;
    const { map: catalogMap } = await buildCostLookup();

    const baseQuery = {
      $or: [
        { status: 'completed', completedAt: { $gte: start, $lte: end } },
        { status: 'returned', returnedAt: { $gte: start, $lte: end } },
        { status: 'pending', createdAt: { $gte: start, $lte: end } },
      ],
    };
    if (status && status !== 'all') {
      if (status === 'completed') baseQuery.$or = [{ status: 'completed', completedAt: { $gte: start, $lte: end } }];
      else if (status === 'returned') baseQuery.$or = [{ status: 'returned', returnedAt: { $gte: start, $lte: end } }];
      else if (status === 'pending') baseQuery.$or = [{ status: 'pending', createdAt: { $gte: start, $lte: end } }];
      else baseQuery.$or = [{ status, createdAt: { $gte: start, $lte: end } }];
    }
    if (paymentMethod && paymentMethod !== 'all') baseQuery.paymentMethod = paymentMethod;
    if (employeeId && employeeId !== 'all') baseQuery.completedBy = employeeId;

    const orders = await Order.find(baseQuery).sort({ createdAt: -1 }).lean();

    let grossSales = 0;
    let discounts = 0;
    let returnsTotal = 0;
    let taxCollected = 0;
    let completedRevenue = 0;
    let completedCount = 0;
    let returnedCount = 0;
    let pendingAmount = 0;

    const byDateMap = new Map();
    const rows = [];

    for (const o of orders) {
      const matchedItems = filterOrderItems(o, { medicineId, category, supplier }, catalogMap);
      if ((medicineId && medicineId !== 'all') || (category && category !== 'all') || (supplier && supplier !== 'all')) {
        if (matchedItems.length === 0) continue;
      }

      const itemSubtotal = matchedItems.reduce((s, it) => s + Number(it.price || 0) * Number(it.quantity || 0), 0);
      const ratio = Number(o.subtotal || 0) > 0 && matchedItems.length !== (o.items || []).length
        ? itemSubtotal / Number(o.subtotal)
        : 1;

      const orderSub = Number(o.subtotal || 0) * ratio;
      const orderDisc = Number(o.discount || 0) * ratio;
      const orderTax = Number(o.tax || 0) * ratio;
      const orderTotal = Number(o.total || 0) * ratio;

      if (o.status === 'completed') {
        grossSales += orderSub;
        discounts += orderDisc;
        taxCollected += orderTax;
        completedRevenue += orderTotal;
        completedCount += 1;

        const dt = o.completedAt || o.createdAt;
        const key = new Date(new Date(dt).getTime() + (tzString === '+03:00' ? 3 * 3600000 : 0))
          .toISOString().split('T')[0];
        const cur = byDateMap.get(key) || { date: key, revenue: 0, netSales: 0, orders: 0 };
        cur.revenue += orderTotal;
        cur.netSales += orderSub - orderDisc;
        cur.orders += 1;
        byDateMap.set(key, cur);
      } else if (o.status === 'returned') {
        grossSales += orderSub;
        returnsTotal += orderTotal;
        returnedCount += 1;
      } else if (o.status === 'pending') {
        pendingAmount += orderTotal;
      }

      rows.push({
        id: String(o._id),
        orderNumber: o.orderNumber || String(o._id).slice(-6),
        customerName: o.customerName,
        itemsCount: matchedItems.reduce((s, it) => s + Number(it.quantity || 0), 0),
        subtotal: orderSub,
        discount: orderDisc,
        tax: orderTax,
        total: orderTotal,
        paymentMethod: o.paymentMethod || '-',
        status: o.status,
        staff: o.completedBy || o.createdBy || '-',
        date: o.completedAt || o.returnedAt || o.createdAt,
      });
    }

    const netSales = completedRevenue - taxCollected; // equals completed subtotal - discount
    const trend = Array.from(byDateMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    res.json({
      summary: {
        grossSales,
        discounts,
        returns: returnsTotal,
        netSales,
        taxCollected,
        totalRevenue: completedRevenue,
        completedOrders: completedCount,
        returnedOrders: returnedCount,
        avgOrderValue: completedCount > 0 ? completedRevenue / completedCount : 0,
        outstandingPayments: pendingAmount,
      },
      trend,
      rows,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 2. Profit & Loss Report
router.get('/profit-loss', authenticate, checkPermission('reports', 'read'), async (req, res) => {
  try {
    const { start, end } = parseDateRange(req.query);
    const { map: catalogMap } = await buildCostLookup();

    const [orders, expenses] = await Promise.all([
      Order.find({
        $or: [
          { status: 'completed', completedAt: { $gte: start, $lte: end } },
          { status: 'returned', returnedAt: { $gte: start, $lte: end } },
        ],
      }).lean(),
      Expense.find({ date: { $gte: start, $lte: end } }).lean(),
    ]);

    let grossSales = 0;
    let discounts = 0;
    let returns = 0;
    let netSales = 0;
    let taxCollected = 0;
    let cogs = 0;

    for (const o of orders) {
      if (o.status === 'completed') {
        grossSales += Number(o.subtotal || 0);
        discounts += Number(o.discount || 0);
        taxCollected += Number(o.tax || 0);
        netSales += Number(o.subtotal || 0) - Number(o.discount || 0);
        for (const item of o.items || []) {
          const unitCost = Number(item.costPrice || 0) > 0
            ? Number(item.costPrice)
            : (catalogMap.get(String(item.medicineId))?.costPrice ?? Number(item.price || 0) * 0.7);
          cogs += unitCost * Number(item.quantity || 0);
        }
      } else if (o.status === 'returned') {
        grossSales += Number(o.subtotal || 0);
        returns += Number(o.subtotal || 0);
      }
    }

    const grossProfit = netSales - cogs;
    const operatingExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const netProfit = grossProfit - operatingExpenses;

    const expenseByCategory = {};
    for (const e of expenses) {
      expenseByCategory[e.category] = (expenseByCategory[e.category] || 0) + Number(e.amount || 0);
    }

    res.json({
      summary: {
        grossSales,
        discounts,
        returns,
        netSales,
        cogs,
        grossProfit,
        grossMargin: netSales > 0 ? (grossProfit / netSales) * 100 : 0,
        operatingExpenses,
        netProfit,
        netMargin: netSales > 0 ? (netProfit / netSales) * 100 : 0,
        taxCollected,
      },
      breakdown: [
        { label: 'Gross Sales (Ex-Tax)', amount: grossSales, type: 'income' },
        { label: 'Less: Discounts', amount: -discounts, type: 'deduction' },
        { label: 'Less: Sales Returns', amount: -returns, type: 'deduction' },
        { label: 'Net Sales', amount: netSales, type: 'subtotal' },
        { label: 'Less: Cost of Goods Sold (COGS)', amount: -cogs, type: 'deduction' },
        { label: 'Gross Profit', amount: grossProfit, type: 'subtotal' },
        { label: 'Less: Operating Expenses', amount: -operatingExpenses, type: 'deduction' },
        { label: 'Net Profit', amount: netProfit, type: 'total' },
      ],
      expenseByCategory: Object.entries(expenseByCategory).map(([category, amount]) => ({ category, amount })),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 3. Inventory Report (with valuation)
router.get('/inventory', authenticate, checkPermission('reports', 'read'), async (req, res) => {
  try {
    const { category, supplier, status } = req.query;
    const [meds, prods] = await Promise.all([
      Medicine.find({}).lean(),
      Product.find({}).lean(),
    ]);

    const items = [];
    let totalCostValuation = 0;
    let totalRetailValuation = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    const pushItem = (raw, itemType) => {
      const qty = Number(itemType === 'medicine' ? raw.stockQty : raw.currentStock) || 0;
      const min = Number(itemType === 'medicine' ? raw.reorderLevel : raw.minStock) || 10;
      const unitPrice = Number(raw.unitPrice || 0);
      const costPrice = Number(raw.costPrice || 0) > 0 ? Number(raw.costPrice) : unitPrice * 0.7;
      const itemStatus = qty === 0 ? 'out-of-stock' : qty < min ? 'low-stock' : 'in-stock';

      if (category && category !== 'all' && raw.category !== category) return;
      if (supplier && supplier !== 'all' && raw.supplier !== supplier) return;
      if (status && status !== 'all' && itemStatus !== status) return;

      const costValue = qty * costPrice;
      const retailValue = qty * unitPrice;
      totalCostValuation += costValue;
      totalRetailValuation += retailValue;
      if (itemStatus === 'low-stock') lowStockCount += 1;
      if (itemStatus === 'out-of-stock') outOfStockCount += 1;

      items.push({
        id: String(raw._id),
        name: raw.name,
        itemType,
        category: raw.category || 'General',
        supplier: raw.supplier || 'Unknown',
        location: raw.location || 'Pharmacy',
        sku: raw.hsnCode || raw.sku || '-',
        batchNumber: raw.batchNumber || '-',
        quantity: qty,
        reorderLevel: min,
        costPrice,
        unitPrice,
        costValue,
        retailValue,
        status: itemStatus,
      });
    };

    for (const m of meds) pushItem(m, 'medicine');
    for (const p of prods) pushItem(p, 'non-medicine');

    res.json({
      summary: {
        totalItems: items.length,
        inStockCount: items.length - lowStockCount - outOfStockCount,
        lowStockCount,
        outOfStockCount,
        totalCostValuation,
        totalRetailValuation,
      },
      items,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 4. Expiry Report
router.get('/expiry', authenticate, checkPermission('reports', 'read'), async (req, res) => {
  try {
    const { category, supplier, status } = req.query;
    const meds = await Medicine.find({ expiryDate: { $ne: null } }).sort({ expiryDate: 1 }).lean();
    const nowMs = Date.now();

    const items = [];
    let expiredCount = 0;
    let expiring30Count = 0;
    let expiring90Count = 0;
    let atRiskValue = 0;

    for (const m of meds) {
      if (category && category !== 'all' && m.category !== category) continue;
      if (supplier && supplier !== 'all' && m.supplier !== supplier) continue;

      const expMs = new Date(m.expiryDate).getTime();
      const daysToExpiry = Math.ceil((expMs - nowMs) / (1000 * 60 * 60 * 24));
      let expStatus = 'good';
      if (daysToExpiry < 0) expStatus = 'expired';
      else if (daysToExpiry <= 30) expStatus = 'expiring-30d';
      else if (daysToExpiry <= 90) expStatus = 'expiring-90d';

      if (status && status !== 'all' && expStatus !== status) continue;

      const qty = Number(m.stockQty || 0);
      const costPrice = Number(m.costPrice || 0) > 0 ? Number(m.costPrice) : Number(m.unitPrice || 0) * 0.7;
      const costValue = qty * costPrice;

      if (expStatus === 'expired') { expiredCount += 1; atRiskValue += costValue; }
      else if (expStatus === 'expiring-30d') { expiring30Count += 1; atRiskValue += costValue; }
      else if (expStatus === 'expiring-90d') { expiring90Count += 1; }

      items.push({
        id: String(m._id),
        name: m.name,
        category: m.category || 'General',
        supplier: m.supplier || 'Unknown',
        batchNumber: m.batchNumber || '-',
        location: m.location || 'Pharmacy',
        quantity: qty,
        expiryDate: m.expiryDate,
        daysToExpiry,
        costValue,
        status: expStatus,
      });
    }

    res.json({
      summary: {
        totalTracked: items.length,
        expiredCount,
        expiring30Count,
        expiring90Count,
        atRiskValue,
      },
      items,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 5. Purchase Report
router.get('/purchases', authenticate, checkPermission('reports', 'read'), async (req, res) => {
  try {
    const { start, end } = parseDateRange(req.query);
    const { supplier, status } = req.query;

    const query = { orderDate: { $gte: start, $lte: end } };
    if (status && status !== 'all') query.status = status;

    const pos = await PurchaseOrder.find(query)
      .populate('supplierId', 'name')
      .sort({ orderDate: -1 })
      .lean();

    const filtered = pos.filter((po) => {
      if (supplier && supplier !== 'all') {
        const supName = po.supplierId?.name || '';
        return supName === supplier || String(po.supplierId?._id) === String(supplier);
      }
      return true;
    });

    let totalPurchased = 0;
    let receivedValue = 0;
    let pendingValue = 0;
    let outstandingPayables = 0;

    const rows = filtered.map((po) => {
      const total = Number(po.totalAmount || 0);
      const paid = Number(po.paidAmount || 0);
      const balance = po.status === 'cancelled' || po.paymentStatus === 'paid' ? 0 : Math.max(0, total - paid);
      if (po.status !== 'cancelled') {
        totalPurchased += total;
        outstandingPayables += balance;
      }
      if (po.status === 'received') receivedValue += total;
      else if (po.status !== 'cancelled') pendingValue += total;

      return {
        id: String(po._id),
        orderNumber: po.orderNumber,
        supplier: po.supplierId?.name || 'Supplier',
        itemsCount: (po.items || []).length,
        totalAmount: total,
        paidAmount: paid,
        balance,
        paymentStatus: po.paymentStatus || 'unpaid',
        status: po.status,
        orderDate: po.orderDate,
      };
    });

    res.json({
      summary: {
        totalOrders: rows.length,
        totalPurchased,
        receivedValue,
        pendingValue,
        outstandingPayables,
      },
      rows,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 6. Medicine Performance Report
router.get('/medicine-performance', authenticate, checkPermission('reports', 'read'), async (req, res) => {
  try {
    const { start, end } = parseDateRange(req.query);
    const { category, supplier } = req.query;
    const { map: catalogMap } = await buildCostLookup();

    const orders = await Order.find({
      status: 'completed',
      completedAt: { $gte: start, $lte: end },
    }).lean();

    const perfMap = new Map();
    for (const o of orders) {
      for (const item of o.items || []) {
        const cat = catalogMap.get(String(item.medicineId));
        const itemCategory = item.category || cat?.category || 'General';
        const itemSupplier = cat?.supplier || 'Unknown';
        if (category && category !== 'all' && itemCategory !== category) continue;
        if (supplier && supplier !== 'all' && itemSupplier !== supplier) continue;

        const key = String(item.medicineId || item.name);
        const qty = Number(item.quantity || 0);
        const rev = Number(item.price || 0) * qty;
        const unitCost = Number(item.costPrice || 0) > 0
          ? Number(item.costPrice)
          : (cat?.costPrice ?? Number(item.price || 0) * 0.7);
        const cost = unitCost * qty;

        const existing = perfMap.get(key) || {
          id: key,
          name: item.name,
          category: itemCategory,
          supplier: itemSupplier,
          unitsSold: 0,
          revenue: 0,
          cogs: 0,
          profit: 0,
          currentStock: cat ? Number(cat.stockQty ?? cat.currentStock ?? 0) : 0,
        };
        existing.unitsSold += qty;
        existing.revenue += rev;
        existing.cogs += cost;
        existing.profit = existing.revenue - existing.cogs;
        perfMap.set(key, existing);
      }
    }

    const items = Array.from(perfMap.values()).sort((a, b) => b.revenue - a.revenue);
    const totalUnits = items.reduce((s, i) => s + i.unitsSold, 0);
    const totalRevenue = items.reduce((s, i) => s + i.revenue, 0);
    const totalProfit = items.reduce((s, i) => s + i.profit, 0);

    res.json({
      summary: {
        uniqueItemsSold: items.length,
        totalUnitsSold: totalUnits,
        totalRevenue,
        totalProfit,
        topItem: items[0]?.name || 'N/A',
      },
      items,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 7. Employee Performance Report
router.get('/employee-performance', authenticate, checkPermission('reports', 'read'), async (req, res) => {
  try {
    const { start, end } = parseDateRange(req.query);
    const [users, orders] = await Promise.all([
      User.find({}).select('fullName email role status').lean(),
      Order.find({
        $or: [
          { status: 'completed', completedAt: { $gte: start, $lte: end } },
          { status: 'returned', returnedAt: { $gte: start, $lte: end } },
        ],
      }).lean(),
    ]);

    const staffMap = new Map();
    for (const u of users) {
      const name = u.fullName || u.email;
      staffMap.set(name, {
        name,
        role: u.role,
        status: u.status,
        completedOrders: 0,
        returnedOrders: 0,
        grossSales: 0,
        discountsGiven: 0,
        netRevenue: 0,
      });
    }

    for (const o of orders) {
      const staffName = o.completedBy || o.returnedBy || o.createdBy || 'Unknown';
      const entry = staffMap.get(staffName) || {
        name: staffName,
        role: o.createdByRole || 'staff',
        status: 'active',
        completedOrders: 0,
        returnedOrders: 0,
        grossSales: 0,
        discountsGiven: 0,
        netRevenue: 0,
      };
      if (o.status === 'completed') {
        entry.completedOrders += 1;
        entry.grossSales += Number(o.subtotal || 0);
        entry.discountsGiven += Number(o.discount || 0);
        entry.netRevenue += Number(o.total || 0);
      } else if (o.status === 'returned') {
        entry.returnedOrders += 1;
      }
      staffMap.set(staffName, entry);
    }

    const rows = Array.from(staffMap.values()).sort((a, b) => b.netRevenue - a.netRevenue);
    res.json({
      summary: {
        activeStaff: users.filter((u) => u.status === 'active').length,
        topPerformer: rows[0]?.name || 'N/A',
        totalRevenue: rows.reduce((s, r) => s + r.netRevenue, 0),
        totalOrders: rows.reduce((s, r) => s + r.completedOrders, 0),
      },
      rows,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 8. Payment Report
router.get('/payments', authenticate, checkPermission('reports', 'read'), async (req, res) => {
  try {
    const { start, end } = parseDateRange(req.query);
    const { paymentMethod } = req.query;

    const query = {
      $or: [
        { status: 'completed', completedAt: { $gte: start, $lte: end } },
        { status: 'pending', createdAt: { $gte: start, $lte: end } },
        { status: 'returned', returnedAt: { $gte: start, $lte: end } },
      ],
    };
    if (paymentMethod && paymentMethod !== 'all') query.paymentMethod = paymentMethod;

    const orders = await Order.find(query).sort({ createdAt: -1 }).lean();

    const methodMap = { cash: 0, card: 0, mobile: 0 };
    const countMap = { cash: 0, card: 0, mobile: 0 };
    let totalCollected = 0;
    let outstandingPayments = 0;
    let pendingCount = 0;
    let refundsTotal = 0;
    let refundedCount = 0;

    for (const o of orders) {
      if (o.status === 'completed') {
        totalCollected += Number(o.total || 0);
        const m = o.paymentMethod || 'cash';
        if (m in methodMap) {
          methodMap[m] += Number(o.total || 0);
          countMap[m] += 1;
        }
      } else if (o.status === 'pending') {
        outstandingPayments += Number(o.total || 0);
        pendingCount += 1;
      } else if (o.status === 'returned') {
        refundsTotal += Number(o.total || 0);
        refundedCount += 1;
      }
    }

    res.json({
      summary: {
        totalCollected,
        outstandingPayments,
        pendingOrders: pendingCount,
        refundsTotal,
        refundedCount,
        cashTotal: methodMap.cash,
        cardTotal: methodMap.card,
        mobileTotal: methodMap.mobile,
      },
      breakdown: Object.keys(methodMap).map((method) => ({
        method,
        amount: methodMap[method],
        count: countMap[method],
        percentage: totalCollected > 0 ? (methodMap[method] / totalCollected) * 100 : 0,
      })),
      rows: orders.map((o) => ({
        id: String(o._id),
        orderNumber: o.orderNumber,
        customerName: o.customerName,
        paymentMethod: o.paymentMethod || (o.status === 'pending' ? 'pending' : '-'),
        total: Number(o.total || 0),
        amountReceived: Number(o.amountReceived || 0),
        change: Number(o.change || 0),
        status: o.status,
        date: o.completedAt || o.returnedAt || o.createdAt,
      })),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 9. Supplier Report
router.get('/suppliers', authenticate, checkPermission('reports', 'read'), async (req, res) => {
  try {
    const { start, end } = parseDateRange(req.query);
    const [suppliers, pos] = await Promise.all([
      Supplier.find({}).lean(),
      PurchaseOrder.find({ orderDate: { $gte: start, $lte: end } }).lean(),
    ]);

    const poBySup = new Map();
    for (const po of pos) {
      const key = String(po.supplierId);
      const cur = poBySup.get(key) || { orders: 0, received: 0, totalSpend: 0, outstanding: 0 };
      if (po.status !== 'cancelled') {
        cur.orders += 1;
        cur.totalSpend += Number(po.totalAmount || 0);
        if (po.status === 'received') cur.received += 1;
        if (po.paymentStatus !== 'paid') {
          cur.outstanding += Math.max(0, Number(po.totalAmount || 0) - Number(po.paidAmount || 0));
        }
      }
      poBySup.set(key, cur);
    }

    const rows = suppliers.map((s) => {
      const stats = poBySup.get(String(s._id)) || { orders: 0, received: 0, totalSpend: 0, outstanding: 0 };
      return {
        id: String(s._id),
        name: s.name,
        category: s.category || '-',
        contactPerson: s.contactPerson || '-',
        phone: s.phone || '-',
        status: s.status,
        ordersInPeriod: stats.orders,
        receivedOrders: stats.received,
        totalSpend: stats.totalSpend,
        outstandingBalance: stats.outstanding,
      };
    });

    res.json({
      summary: {
        totalSuppliers: rows.length,
        activeSuppliers: rows.filter((r) => r.status === 'active').length,
        totalSpend: rows.reduce((s, r) => s + r.totalSpend, 0),
        outstandingPayables: rows.reduce((s, r) => s + r.outstandingBalance, 0),
      },
      rows,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 10. Sales Return Report
router.get('/returns', authenticate, checkPermission('reports', 'read'), async (req, res) => {
  try {
    const { start, end } = parseDateRange(req.query);
    const orders = await Order.find({
      status: 'returned',
      returnedAt: { $gte: start, $lte: end },
    })
      .sort({ returnedAt: -1 })
      .lean();

    const totalRefunded = orders.reduce((s, o) => s + Number(o.total || 0), 0);
    const totalUnitsReturned = orders.reduce(
      (s, o) => s + (o.items || []).reduce((is, it) => is + Number(it.quantity || 0), 0),
      0
    );

    res.json({
      summary: {
        returnedOrders: orders.length,
        totalRefunded,
        totalUnitsReturned,
        avgRefund: orders.length > 0 ? totalRefunded / orders.length : 0,
      },
      rows: orders.map((o) => ({
        id: String(o._id),
        orderNumber: o.orderNumber,
        customerName: o.customerName,
        itemsCount: (o.items || []).reduce((is, it) => is + Number(it.quantity || 0), 0),
        subtotal: Number(o.subtotal || 0),
        tax: Number(o.tax || 0),
        total: Number(o.total || 0),
        reason: o.returnReason || 'Not specified',
        returnedBy: o.returnedBy || '-',
        returnedAt: o.returnedAt || o.updatedAt,
      })),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 11. Stock Adjustment Report
router.get('/stock-adjustments', authenticate, checkPermission('reports', 'read'), async (req, res) => {
  try {
    const { start, end } = parseDateRange(req.query);
    const { medicineId, status } = req.query;

    const query = { date: { $gte: start, $lte: end } };
    if (medicineId && medicineId !== 'all') query.medicineId = medicineId;
    if (status && status !== 'all') query.type = status;

    const movements = await StockMovement.find(query)
      .populate('medicineId', 'name category')
      .populate('performedBy', 'fullName email')
      .sort({ date: -1 })
      .lean();

    let totalIn = 0;
    let totalOut = 0;
    let adjustmentCount = 0;
    let discrepancyCount = 0;

    const rows = movements.map((m) => {
      const isOut = ['out', 'expired', 'damaged'].includes(m.type);
      const qty = Number(m.quantity || 0);
      if (isOut) totalOut += qty;
      else if (m.type === 'in' || m.type === 'return') totalIn += qty;
      if (m.type === 'adjustment') adjustmentCount += 1;

      const expectedNew = isOut
        ? Number(m.previousStock) - qty
        : m.type === 'in' || m.type === 'return'
        ? Number(m.previousStock) + qty
        : Number(m.newStock);
      const reconciled = expectedNew === Number(m.newStock);
      if (!reconciled) discrepancyCount += 1;

      return {
        id: String(m._id),
        medicine: m.medicineId?.name || 'Unknown',
        category: m.medicineId?.category || '-',
        type: m.type,
        quantity: qty,
        previousStock: m.previousStock,
        newStock: m.newStock,
        reconciled,
        reason: m.reason,
        performedBy: m.performedBy?.fullName || m.performedBy?.email || 'System',
        date: m.date,
      };
    });

    res.json({
      summary: {
        totalMovements: rows.length,
        totalIn,
        totalOut,
        adjustmentCount,
        discrepancyCount,
      },
      rows,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 12. Expense Report
router.get('/expenses', authenticate, checkPermission('reports', 'read'), async (req, res) => {
  try {
    const { start, end } = parseDateRange(req.query);
    const { category, paymentMethod } = req.query;

    const query = { date: { $gte: start, $lte: end } };
    if (category && category !== 'all') query.category = category;
    if (paymentMethod && paymentMethod !== 'all') query.paymentMethod = paymentMethod;

    const expenses = await Expense.find(query).sort({ date: -1 }).lean();
    const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);

    const byCat = {};
    for (const e of expenses) {
      byCat[e.category] = (byCat[e.category] || 0) + Number(e.amount || 0);
    }

    res.json({
      summary: {
        totalExpenses,
        expenseCount: expenses.length,
        avgExpense: expenses.length > 0 ? totalExpenses / expenses.length : 0,
      },
      byCategory: Object.entries(byCat).map(([cat, amount]) => ({ category: cat, amount })),
      rows: expenses.map((e) => ({
        id: String(e._id),
        title: e.title,
        category: e.category,
        amount: Number(e.amount || 0),
        paymentMethod: e.paymentMethod,
        reference: e.reference || '-',
        notes: e.notes || '',
        createdBy: e.createdBy || 'System',
        date: e.date,
      })),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 13. Tax Report
router.get('/tax', authenticate, checkPermission('reports', 'read'), async (req, res) => {
  try {
    const { start, end } = parseDateRange(req.query);
    const orders = await Order.find({
      $or: [
        { status: 'completed', completedAt: { $gte: start, $lte: end } },
        { status: 'returned', returnedAt: { $gte: start, $lte: end } },
      ],
    }).lean();

    let taxableSales = 0;
    let totalTaxCollected = 0;
    let returnedTax = 0;
    const taxRuleMap = new Map();

    for (const o of orders) {
      if (o.status === 'completed') {
        const orderTax = Number(o.tax || 0);
        totalTaxCollected += orderTax;
        if (orderTax > 0) taxableSales += Number(o.subtotal || 0) - Number(o.discount || 0);

        if (Array.isArray(o.taxes) && o.taxes.length > 0) {
          for (const tx of o.taxes) {
            const key = `${tx.name || 'Tax'} (${tx.rate || 0}%)`;
            const cur = taxRuleMap.get(key) || { name: tx.name || 'Tax', rate: tx.rate || 0, amount: 0, orders: 0 };
            cur.amount += Number(tx.amount || 0);
            cur.orders += 1;
            taxRuleMap.set(key, cur);
          }
        } else if (orderTax > 0) {
          const cur = taxRuleMap.get('Standard Tax') || { name: 'Standard Tax', rate: 0, amount: 0, orders: 0 };
          cur.amount += orderTax;
          cur.orders += 1;
          taxRuleMap.set('Standard Tax', cur);
        }
      } else if (o.status === 'returned') {
        returnedTax += Number(o.tax || 0);
      }
    }

    res.json({
      summary: {
        taxableSales,
        totalTaxCollected,
        returnedTax,
        netTaxPayable: Math.max(0, totalTaxCollected - returnedTax),
      },
      byRule: Array.from(taxRuleMap.values()),
      rows: orders
        .filter((o) => Number(o.tax || 0) > 0)
        .map((o) => ({
          id: String(o._id),
          orderNumber: o.orderNumber,
          subtotal: Number(o.subtotal || 0),
          tax: Number(o.tax || 0),
          total: Number(o.total || 0),
          status: o.status,
          date: o.completedAt || o.returnedAt || o.createdAt,
        })),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 14. Audit Log Report
router.get('/audit-logs', authenticate, checkPermission('audit_logs', 'read'), async (req, res) => {
  try {
    const { start, end } = parseDateRange(req.query);
    const { employeeId } = req.query;

    const query = { timestamp: { $gte: start, $lte: end } };
    if (employeeId && employeeId !== 'all') query.userId = employeeId;

    const logs = await AuditLog.find(query)
      .populate('userId', 'fullName email role')
      .sort({ timestamp: -1 })
      .limit(200)
      .lean();

    const loginCount = logs.filter((l) => String(l.action || '').toUpperCase().includes('LOGIN')).length;
    const changeCount = logs.length - loginCount;

    res.json({
      summary: {
        totalEvents: logs.length,
        loginEvents: loginCount,
        dataChanges: changeCount,
      },
      rows: logs.map((l) => ({
        id: String(l._id),
        user: l.userId?.fullName || l.userId?.email || 'System',
        role: l.userId?.role || '-',
        action: l.action,
        entity: l.entity || '-',
        ipAddress: l.ipAddress || '-',
        timestamp: l.timestamp || l.createdAt,
      })),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Reorder suggestions & 30-day demand forecasting
router.get('/reorder-suggestions', authenticate, checkPermission('reports', 'read'), async (req, res) => {
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const [medicines, recentOrders] = await Promise.all([
      Medicine.find({}).select('name category supplier stockQty reorderLevel costPrice unitPrice').lean(),
      Order.find({ status: 'completed', completedAt: { $gte: thirtyDaysAgo } }).select('items').lean(),
    ]);

    const sold30d = new Map();
    for (const o of recentOrders) {
      for (const it of o.items || []) {
        const id = String(it.medicineId);
        sold30d.set(id, (sold30d.get(id) || 0) + (Number(it.quantity) || 0));
      }
    }

    const suggestions = [];
    for (const m of medicines) {
      const id = String(m._id);
      const unitsSold30d = sold30d.get(id) || 0;
      const dailyVelocity = unitsSold30d / 30;
      const daysOfCover = dailyVelocity > 0 ? Math.floor(m.stockQty / dailyVelocity) : null;
      const needsReorder = m.stockQty <= (m.reorderLevel || 10) || (daysOfCover !== null && daysOfCover <= 14);
      if (needsReorder) {
        const targetStock = Math.max((m.reorderLevel || 10) * 3, Math.ceil(dailyVelocity * 30));
        suggestions.push({
          id,
          name: m.name,
          category: m.category,
          supplier: m.supplier || 'Unknown',
          currentStock: m.stockQty,
          reorderLevel: m.reorderLevel || 10,
          unitsSold30d,
          dailyVelocity: Number(dailyVelocity.toFixed(2)),
          daysOfCover,
          suggestedOrderQty: Math.max(0, targetStock - m.stockQty),
        });
      }
    }

    res.json({ suggestions, total: suggestions.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;

