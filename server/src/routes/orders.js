const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Medicine = require('../models/Medicine');
const Product = require('../models/Product');
const Batch = require('../models/Batch');
const Customer = require('../models/Customer');
const StockMovement = require('../models/StockMovement');
const Settings = require('../models/Settings');
const authenticate = require('../middleware/auth');
const { checkPermission, requireRole } = require('../middleware/rbac');
const notificationService = require('../services/notificationService');
const withTransaction = require('../utils/withTransaction');
const { logAudit } = require('../utils/auditLogger');

// Get all pending orders (for cashier)
router.get('/pending', authenticate, checkPermission('sales', 'read'), async (req, res) => {
  try {
    const orders = await Order.find({ status: 'pending' })
      .sort({ createdAt: -1 });
    
    res.json({ orders });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all orders (with filters)
router.get('/', authenticate, checkPermission('sales', 'read'), async (req, res) => {
  try {
    const { status, startDate, endDate } = req.query;
    
    const query = {};
    if (status) query.status = status;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }
    
    const orders = await Order.find(query)
      .sort({ createdAt: -1 });
    
    res.json({ orders });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get sales analytics/reports (MUST be before /:id route)
router.get('/analytics', authenticate, checkPermission('reports', 'read'), async (req, res) => {
  try {
    console.log('📊 Analytics endpoint called by user:', req.user);
    console.log('📊 Query params:', req.query);
    
    const { startDate, endDate, groupBy = 'day' } = req.query;
    
    // Default to last 7 days if no dates provided (UTC day boundaries to match YYYY-MM-DD keys)
    const start = startDate
      ? new Date(`${String(startDate).split('T')[0]}T00:00:00.000Z`)
      : new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
    if (!startDate) start.setUTCHours(0, 0, 0, 0);

    const end = endDate
      ? new Date(`${String(endDate).split('T')[0]}T23:59:59.999Z`)
      : new Date();
    if (!endDate) end.setUTCHours(23, 59, 59, 999);
    
    console.log('📊 Sales analytics query:', { start, end, groupBy });
    
    // Aggregate completed orders directly in MongoDB to avoid loading full documents into Node memory
    const [facetResult] = await Order.aggregate([
      {
        $match: {
          status: 'completed',
          completedAt: { $gte: start, $lte: end }
        }
      },
      {
        $facet: {
          salesByDate: [
            {
              $group: {
                _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt', timezone: 'UTC' } },
                revenue: { $sum: '$total' },
                transactions: { $sum: 1 },
                items: { $sum: { $sum: '$items.quantity' } }
              }
            }
          ],
          paymentMethods: [
            { $match: { paymentMethod: { $ne: null } } },
            {
              $group: {
                _id: '$paymentMethod',
                amount: { $sum: '$total' }
              }
            }
          ],
          cashierPerformance: [
            { $match: { completedBy: { $ne: null } } },
            {
              $group: {
                _id: '$completedBy',
                revenue: { $sum: '$total' },
                transactions: { $sum: 1 }
              }
            },
            { $project: { _id: 0, name: '$_id', revenue: 1, transactions: 1 } }
          ],
          summary: [
            {
              $group: {
                _id: null,
                totalRevenue: { $sum: '$total' },
                totalTransactions: { $sum: 1 }
              }
            }
          ]
        }
      }
    ]);

    const salesByDate = {};
    for (const row of facetResult?.salesByDate || []) {
      salesByDate[row._id] = {
        date: row._id,
        revenue: row.revenue || 0,
        transactions: row.transactions || 0,
        items: row.items || 0
      };
    }

    const paymentMethods = { cash: 0, card: 0, mobile: 0 };
    for (const row of facetResult?.paymentMethods || []) {
      if (row._id in paymentMethods) {
        paymentMethods[row._id] = row.amount || 0;
      }
    }

    const cashierPerformance = facetResult?.cashierPerformance || [];
    const summaryRow = facetResult?.summary?.[0] || { totalRevenue: 0, totalTransactions: 0 };
    const totalRevenue = summaryRow.totalRevenue || 0;
    const totalTransactions = summaryRow.totalTransactions || 0;
    const avgOrderValue = totalTransactions > 0 ? totalRevenue / totalTransactions : 0;

    // Fill missing dates
    const salesData = [];
    const currentDate = new Date(start);

    while (currentDate <= end) {
      const dateKey = currentDate.toISOString().split('T')[0];
      salesData.push(salesByDate[dateKey] || {
        date: dateKey,
        revenue: 0,
        transactions: 0,
        items: 0
      });
      currentDate.setUTCDate(currentDate.getUTCDate() + 1);
    }

    // Calculate payment method percentages
    const totalPayments = Object.values(paymentMethods).reduce((sum, amount) => sum + amount, 0);
    const paymentMethodsWithPercentage = Object.entries(paymentMethods).map(([method, amount]) => ({
      method,
      amount,
      percentage: totalPayments > 0 ? (amount / totalPayments) * 100 : 0
    }));

    res.json({
      summary: {
        totalRevenue,
        totalTransactions,
        avgOrderValue,
        dateRange: { start, end }
      },
      salesData,
      paymentMethods: paymentMethodsWithPercentage,
      cashierPerformance
    });
  } catch (error) {
    console.error('❌ Error getting sales analytics:', error);
    res.status(500).json({ message: error.message });
  }
});

// Get single order
router.get('/:id', authenticate, checkPermission('sales', 'read'), async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create order (pharmacist)
router.post('/', authenticate, checkPermission('sales', 'create'), async (req, res) => {
  try {
    const { customerName, customerPhone, items, discount: rawDiscount = 0 } = req.body;
    
    // Validate required fields
    if (!customerName || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Customer name and items are required' });
    }
    
    if (!req.user.fullName) {
      return res.status(400).json({ message: 'User fullName not found in token. Please logout and login again.' });
    }

    // Recalculate prices and totals from authoritative DB records
    const verifiedItems = [];
    let subtotal = 0;

    for (const item of items) {
      const qty = Number(item.quantity);
      if (!item.medicineId || !Number.isInteger(qty) || qty < 1) {
        return res.status(400).json({ message: 'Each item must have a valid medicineId and positive integer quantity' });
      }

      const medicine = await Medicine.findById(item.medicineId).lean();
      if (medicine) {
        if (medicine.expiryDate && new Date(medicine.expiryDate) <= new Date()) {
          return res.status(400).json({ message: `Cannot sell expired medicine: ${medicine.name}` });
        }
        if (medicine.stockQty < qty) {
          return res.status(400).json({ message: `Insufficient stock for ${medicine.name}. Available: ${medicine.stockQty}` });
        }
        const price = Number(medicine.unitPrice) || 0;
        const costPrice = Number(medicine.costPrice) || 0;
        subtotal += price * qty;
        verifiedItems.push({
          medicineId: String(medicine._id),
          name: medicine.name,
          generic: medicine.genericName || item.generic || '',
          price,
          costPrice,
          quantity: qty,
          category: medicine.category
        });
        continue;
      }

      const product = await Product.findById(item.medicineId).lean();
      if (product) {
        if (product.currentStock < qty) {
          return res.status(400).json({ message: `Insufficient stock for ${product.name}. Available: ${product.currentStock}` });
        }
        const price = Number(product.unitPrice) || 0;
        const costPrice = Number(product.costPrice) || 0;
        subtotal += price * qty;
        verifiedItems.push({
          medicineId: String(product._id),
          name: product.name,
          generic: item.generic || '',
          price,
          costPrice,
          quantity: qty,
          category: product.category
        });
        continue;
      }

      return res.status(400).json({ message: `Item not found in inventory: ${item.name || item.medicineId}` });
    }

    const parsedDiscount = Number(rawDiscount);
    const discount = Number.isFinite(parsedDiscount) && parsedDiscount > 0
      ? Math.min(parsedDiscount, subtotal)
      : 0;
    const taxableBase = Math.max(0, subtotal - discount);

    const incomingTaxes = Array.isArray(req.body.taxes) ? req.body.taxes : [];
    let taxes = incomingTaxes.map((tx) => ({
      name: String(tx.name || 'Tax'),
      rate: Number(tx.rate) || 0,
      amount: Number(tx.amount) || 0,
      includedInPrice: Boolean(tx.includedInPrice),
    }));

    if (taxes.length === 0) {
      const settings = await Settings.findOne().lean();
      if (settings?.taxEnabled) {
        const rules = Array.isArray(settings.taxes) && settings.taxes.length > 0
          ? settings.taxes.filter((t) => t.isActive && t.rate > 0)
          : settings.taxRate > 0
            ? [{ name: settings.taxName || 'VAT', rate: settings.taxRate, appliesTo: 'all', includedInPrice: Boolean(settings.taxIncluded) }]
            : [];
        taxes = rules.map((r) => {
          const amount = r.includedInPrice
            ? taxableBase - taxableBase / (1 + r.rate / 100)
            : (taxableBase * r.rate) / 100;
          return {
            name: r.name,
            rate: Number(r.rate),
            amount: Number(amount.toFixed(2)),
            includedInPrice: Boolean(r.includedInPrice),
          };
        });
      }
    }

    const exclusiveTax = taxes
      .filter((t) => !t.includedInPrice)
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
    const tax = Number(taxes.reduce((sum, t) => sum + (Number(t.amount) || 0), 0).toFixed(2));
    const total = Number((taxableBase + exclusiveTax).toFixed(2));
    
    const order = new Order({
      customerName,
      customerPhone,
      items: verifiedItems,
      subtotal,
      discount,
      tax,
      taxes,
      total,
      createdBy: req.user.fullName,
      createdByRole: req.user.role,
      status: 'pending'
    });
    
    await order.save();
    
    console.log('✅ Order created successfully:', order.orderNumber);

    // Notify cashiers about the new pending order
    try {
      const itemsSummary = items.slice(0, 3).map(item => item.name).join(', ');
      const moreItems = items.length > 3 ? ` and ${items.length - 3} more` : '';
      
      await notificationService.createNotificationForRoles({
        roles: ['cashier'],
        type: 'info',
        category: 'sales',
        title: 'New Order Ready for Payment',
        message: `${req.user.fullName} created order ${order.orderNumber} for ${customerName}. Items: ${itemsSummary}${moreItems}. Total: ETB ${total.toFixed(2)}`,
        link: `/sales`,
        priority: 'high',
        metadata: {
          orderId: order._id,
          orderNumber: order.orderNumber,
          customerName,
          total,
          itemCount: items.length,
          createdBy: req.user.fullName,
          createdByRole: req.user.role
        }
      });
      
      console.log(`✅ Notification sent to cashiers for order ${order.orderNumber}`);
    } catch (notifError) {
      console.error('⚠️ Error sending order notification to cashiers:', notifError);
      // Don't fail the order creation if notification fails
    }
    
    res.status(201).json({
      message: 'Order created successfully',
      order
    });
  } catch (error) {
    console.log('❌ Error creating order:', error.message);
    res.status(400).json({ message: error.message });
  }
});

// Complete order (cashier)
router.post('/:id/complete', authenticate, checkPermission('sales', 'create'), async (req, res) => {
  const decrementedItems = [];
  const rollbackStock = async () => {
    for (const entry of decrementedItems) {
      if (entry.type === 'medicine') {
        await Medicine.findByIdAndUpdate(entry.id, { $inc: { stockQty: entry.quantity } });
      } else {
        await Product.findByIdAndUpdate(entry.id, { $inc: { currentStock: entry.quantity } });
      }
    }
  };

  try {
    const { paymentMethod, amountReceived, change } = req.body;
    if (!['cash', 'card', 'mobile'].includes(paymentMethod)) {
      return res.status(400).json({ message: 'Valid paymentMethod (cash, card, mobile) is required' });
    }
    
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    if (order.status !== 'pending') {
      return res.status(400).json({ message: 'Order is not pending' });
    }
    const receivedNum = amountReceived !== undefined ? Number(amountReceived) : order.total;
    if (paymentMethod === 'cash' && (!Number.isFinite(receivedNum) || receivedNum < order.total)) {
      return res.status(400).json({ message: `Amount received (${receivedNum}) cannot be less than order total (${order.total})` });
    }

    const soldItems = [];
    const soldOutItems = [];
    const stockNotifications = [];

    const completedOrder = await withTransaction(async (session) => {
      const sOpt = session ? { session } : {};

      for (const item of order.items) {
        const medCheck = await Medicine.findById(item.medicineId).select('name expiryDate').session(session || null).lean();
        if (medCheck && medCheck.expiryDate && new Date(medCheck.expiryDate) <= new Date()) {
          const err = new Error(`Cannot sell expired medicine: ${medCheck.name}`);
          err.status = 400;
          throw err;
        }

        // Try atomic decrement on Medicine first
        const medicine = await Medicine.findOneAndUpdate(
          { _id: item.medicineId, stockQty: { $gte: item.quantity } },
          { $inc: { stockQty: -item.quantity } },
          { new: true, ...sOpt }
        );

        if (medicine) {
          if (!session) decrementedItems.push({ type: 'medicine', id: medicine._id, quantity: item.quantity });
          const oldStock = medicine.stockQty + item.quantity;

          const nextStatus = medicine.stockQty === 0
            ? 'out_of_stock'
            : medicine.stockQty <= medicine.reorderLevel
              ? 'low_stock'
              : medicine.status;
          if (nextStatus !== medicine.status) {
            await Medicine.findByIdAndUpdate(medicine._id, { status: nextStatus }, sOpt);
            medicine.status = nextStatus;
          }

          // FEFO: deduct from active non-recalled Batch records (earliest expiry first) if any exist
          const activeBatches = await Batch.find({
            medicine: medicine._id,
            status: { $in: ['active', 'expiring_soon'] },
            remainingQty: { $gt: 0 },
            expiryDate: { $gt: new Date() },
          })
            .sort({ expiryDate: 1 })
            .session(session || null);
          let toDeduct = item.quantity;
          for (const b of activeBatches) {
            if (toDeduct <= 0) break;
            const take = Math.min(b.remainingQty, toDeduct);
            b.remainingQty -= take;
            toDeduct -= take;
            await b.save(sOpt);
          }

          soldItems.push({ name: medicine.name, quantity: item.quantity, newStock: medicine.stockQty });
          if (medicine.stockQty === 0) {
            soldOutItems.push(medicine.name);
            if (oldStock > 0) stockNotifications.push(() => notificationService.notifyOutOfStock(medicine));
          } else if (medicine.stockQty <= medicine.reorderLevel && oldStock > medicine.reorderLevel) {
            stockNotifications.push(() => notificationService.notifyLowStock(medicine));
          }
          continue;
        }

        // Check if medicine exists (means insufficient stock)
        const existingMedicine = await Medicine.findById(item.medicineId).select('name stockQty').session(session || null).lean();
        if (existingMedicine) {
          const err = new Error(`Insufficient stock for ${item.name}. Available: ${existingMedicine.stockQty}, Required: ${item.quantity}`);
          err.status = 400;
          throw err;
        }

        // Try atomic decrement on Product
        const product = await Product.findOneAndUpdate(
          { _id: item.medicineId, currentStock: { $gte: item.quantity } },
          { $inc: { currentStock: -item.quantity } },
          { new: true, ...sOpt }
        );

        if (product) {
          if (!session) decrementedItems.push({ type: 'product', id: product._id, quantity: item.quantity });
          const oldStock = product.currentStock + item.quantity;

          const nextStatus = product.currentStock === 0
            ? 'out-of-stock'
            : product.currentStock < product.minStock
              ? 'low-stock'
              : product.currentStock > product.maxStock
                ? 'overstocked'
                : 'in-stock';
          if (nextStatus !== product.status) {
            await Product.findByIdAndUpdate(product._id, { status: nextStatus }, sOpt);
            product.status = nextStatus;
          }

          soldItems.push({ name: product.name, quantity: item.quantity, newStock: product.currentStock });
          if (product.currentStock === 0) {
            soldOutItems.push(product.name);
            if (oldStock > 0) {
              stockNotifications.push(() => notificationService.notifyOutOfStock({
                _id: product._id,
                name: product.name,
                strength: '',
                stockQty: product.currentStock
              }));
            }
          } else if (product.currentStock < product.minStock && oldStock >= product.minStock) {
            stockNotifications.push(() => notificationService.notifyLowStock({
              _id: product._id,
              name: product.name,
              strength: '',
              stockQty: product.currentStock,
              reorderLevel: product.minStock
            }));
          }
          continue;
        }

        const existingProduct = await Product.findById(item.medicineId).select('name currentStock').session(session || null).lean();
        if (existingProduct) {
          const err = new Error(`Insufficient stock for ${item.name}. Available: ${existingProduct.currentStock}, Required: ${item.quantity}`);
          err.status = 400;
          throw err;
        }

        const err = new Error(`Item not found in inventory: ${item.name}`);
        err.status = 400;
        throw err;
      }

      const updated = await Order.findOneAndUpdate(
        { _id: req.params.id, status: 'pending' },
        {
          $set: {
            status: 'completed',
            completedBy: req.user.fullName,
            completedAt: new Date(),
            paymentMethod,
            amountReceived,
            change
          }
        },
        { new: true, ...sOpt }
      );

      if (!updated) {
        const err = new Error('Order was already completed or cancelled');
        err.status = 409;
        throw err;
      }
      return updated;
    });

    // Dispatch stock notifications only after order is committed
    for (const sendNotif of stockNotifications) {
      try {
        await sendNotif();
      } catch (notifError) {
        console.error('⚠️ Error sending stock notification:', notifError);
      }
    }

    // Send sale completion notification to admin
    try {
      // Create a detailed message about items sold
      const itemsSummary = soldItems.map(item => 
        `${item.name} (${item.quantity} units, ${item.newStock} remaining)`
      ).join(', ');

      // Send payment received notification
      await notificationService.notifyPaymentReceived({
        _id: order._id,
        amount: `ETB ${order.total.toFixed(2)}`,
        invoiceNumber: order.orderNumber,
        saleId: order._id
      });

      // Send notification about items sold
      await notificationService.createNotificationForRoles({
        roles: ['admin'],
        type: 'info',
        category: 'sales',
        title: `Sale Completed - ${order.orderNumber}`,
        message: `${req.user.fullName} completed sale: ${itemsSummary}`,
        link: `/sales`,
        priority: 'medium',
        metadata: { 
          orderId: order._id,
          orderNumber: order.orderNumber,
          soldItems,
          completedBy: req.user.fullName
        }
      });

      // If items are sold out, send special notification
      if (soldOutItems.length > 0) {
        await notificationService.createNotificationForRoles({
          roles: ['admin', 'pharmacist'],
          type: 'urgent',
          category: 'inventory',
          title: `Items Sold Out`,
          message: `The following items are now out of stock: ${soldOutItems.join(', ')}`,
          link: '/inventory',
          priority: 'urgent',
          metadata: { soldOutItems, orderId: order._id }
        });
      }

      // If it's a large transaction (over 1000), send special notification
      if (order.total >= 1000) {
        await notificationService.notifyLargeTransaction({
          _id: order._id,
          totalAmount: `ETB ${order.total.toFixed(2)}`,
          invoiceNumber: order.orderNumber
        });
      }

      console.log(`✅ Sale notifications sent for order ${order.orderNumber}`);
    } catch (notifError) {
      console.error('⚠️ Error sending sale notifications:', notifError);
      // Don't fail the order completion if notification fails
    }
    
    if (completedOrder.customerId) {
      const earnedPoints = Math.floor(Number(completedOrder.total || 0) / 10);
      await Customer.findByIdAndUpdate(completedOrder.customerId, {
        $inc: {
          totalPurchases: Number(completedOrder.total || 0),
          loyaltyPoints: earnedPoints,
        },
        $set: { lastPurchaseDate: new Date() },
      }).catch((err) => console.error('⚠️ Customer stats update failed:', err.message));
    }

    await logAudit({
      req,
      action: 'update',
      entity: 'Order',
      entityId: completedOrder._id,
      changes: { after: { status: 'completed', total: completedOrder.total, paymentMethod } },
    });

    res.json({
      message: 'Order completed successfully and inventory updated',
      order: completedOrder
    });
  } catch (error) {
    if (decrementedItems.length > 0) {
      await rollbackStock().catch(rbErr => console.error('⚠️ Rollback failed:', rbErr));
    }
    if (error.status) {
      return res.status(error.status).json({ message: error.message });
    }
    console.error('❌ Error completing order:', error);
    
    // Send failed transaction notification
    try {
      await notificationService.notifyFailedTransaction({
        orderId: req.params.id,
        reason: error.message,
        timestamp: new Date()
      });
    } catch (notifError) {
      console.error('⚠️ Error sending failed transaction notification:', notifError);
    }
    
    res.status(400).json({ message: error.message });
  }
});

// Cancel order
router.post('/:id/cancel', authenticate, requireRole('admin', 'pharmacist', 'cashier'), async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    if (order.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending orders can be cancelled' });
    }
    
    order.status = 'cancelled';
    order.cancelledBy = req.user.fullName;
    order.cancelledAt = new Date();
    await order.save();

    // Send cancelled transaction notification
    try {
      await notificationService.notifyFailedTransaction({
        orderId: order._id,
        invoiceNumber: order.orderNumber,
        reason: 'Order cancelled by user',
        cancelledBy: req.user.fullName,
        timestamp: new Date()
      });
    } catch (notifError) {
      console.error('⚠️ Error sending cancellation notification:', notifError);
    }
    
    res.json({
      message: 'Order cancelled successfully',
      order
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Return / refund completed order and restore stock
router.post('/:id/return', authenticate, requireRole('admin', 'pharmacist', 'cashier'), async (req, res) => {
  try {
    const reason = String(req.body?.reason || 'Customer return').trim();
    const returnedOrder = await withTransaction(async (session) => {
      const sOpt = session ? { session } : {};
      const updated = await Order.findOneAndUpdate(
        { _id: req.params.id, status: 'completed' },
        {
          $set: {
            status: 'returned',
            returnedBy: req.user.fullName,
            returnedAt: new Date(),
            returnReason: reason
          }
        },
        { new: true, ...sOpt }
      );

      if (!updated) {
        const err = new Error('Only completed orders can be returned');
        err.status = 400;
        throw err;
      }

      for (const item of updated.items || []) {
        const qty = Number(item.quantity) || 0;
        if (!item.medicineId || qty <= 0) continue;

        const medicine = await Medicine.findById(item.medicineId).session(session || null);
        if (medicine) {
          const previousStock = medicine.stockQty;
          const newStock = previousStock + qty;
          medicine.stockQty = newStock;
          medicine.status = newStock === 0
            ? 'out_of_stock'
            : newStock <= medicine.reorderLevel
              ? 'low_stock'
              : 'active';
          await medicine.save(sOpt);

          await StockMovement.create([{
            medicineId: medicine._id,
            type: 'return',
            quantity: qty,
            previousStock,
            newStock,
            reason: `Order ${updated.orderNumber} returned: ${reason}`,
            referenceType: 'return',
            referenceId: updated._id,
            referenceNumber: updated.orderNumber,
            performedBy: req.user.id
          }], sOpt);
        } else {
          await Product.findByIdAndUpdate(
            item.medicineId,
            { $inc: { currentStock: qty } },
            sOpt
          );
        }
      }
      return updated;
    });

    await logAudit({
      req,
      action: 'update',
      entity: 'Order',
      entityId: returnedOrder._id,
      changes: { after: { status: 'returned', returnReason: reason, total: returnedOrder.total } },
    });

    res.json({
      message: 'Order returned and inventory restored',
      order: returnedOrder
    });
  } catch (error) {
    res.status(error.status || 400).json({ message: error.message });
  }
});

// Create sample orders for testing (development only, admin only)
router.post('/create-sample-data', authenticate, requireRole('admin'), async (req, res) => {
  try {
    // Only allow in development
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({ message: 'Not allowed in production' });
    }
    
    // Clear existing orders
    await Order.deleteMany({});
    
    // Create sample completed orders
    const sampleOrders = [
      {
        customerName: 'Alemayehu Tadesse',
        customerPhone: '+251911234567',
        items: [
          {
            medicineId: '507f1f77bcf86cd799439011',
            name: 'Amoxicillin 500mg',
            generic: 'Amoxicillin',
            price: 25.50,
            quantity: 2,
            category: 'Antibiotics'
          },
          {
            medicineId: '507f1f77bcf86cd799439012',
            name: 'Paracetamol 500mg',
            generic: 'Paracetamol',
            price: 5.00,
            quantity: 10,
            category: 'Analgesics'
          }
        ],
        subtotal: 101.00,
        discount: 1.00,
        total: 100.00,
        status: 'completed',
        createdBy: req.user.fullName,
        createdByRole: req.user.role,
        completedBy: 'Dawit Tesfaye',
        completedAt: new Date('2026-04-25T10:30:00Z'),
        paymentMethod: 'cash',
        amountReceived: 100.00,
        change: 0.00
      },
      {
        customerName: 'Hanna Girma',
        customerPhone: '+251922345678',
        items: [
          {
            medicineId: '507f1f77bcf86cd799439013',
            name: 'Metformin 850mg',
            generic: 'Metformin HCl',
            price: 15.75,
            quantity: 3,
            category: 'Antidiabetics'
          }
        ],
        subtotal: 47.25,
        discount: 0.00,
        total: 47.25,
        status: 'completed',
        createdBy: req.user.fullName,
        createdByRole: req.user.role,
        completedBy: 'Dawit Tesfaye',
        completedAt: new Date('2026-04-24T14:15:00Z'),
        paymentMethod: 'card',
        amountReceived: 47.25,
        change: 0.00
      },
      {
        customerName: 'Mulugeta Bekele',
        customerPhone: '+251933456789',
        items: [
          {
            medicineId: '507f1f77bcf86cd799439014',
            name: 'Atorvastatin 20mg',
            generic: 'Atorvastatin Calcium',
            price: 32.00,
            quantity: 1,
            category: 'Cardiovascular'
          },
          {
            medicineId: '507f1f77bcf86cd799439012',
            name: 'Paracetamol 500mg',
            generic: 'Paracetamol',
            price: 5.00,
            quantity: 5,
            category: 'Analgesics'
          }
        ],
        subtotal: 57.00,
        discount: 2.00,
        total: 55.00,
        status: 'completed',
        createdBy: req.user.fullName,
        createdByRole: req.user.role,
        completedBy: 'Alemayehu Tadesse',
        completedAt: new Date('2026-04-23T16:45:00Z'),
        paymentMethod: 'mobile',
        amountReceived: 55.00,
        change: 0.00
      },
      {
        customerName: 'Selamawit Tesfaye',
        customerPhone: '+251944567890',
        items: [
          {
            medicineId: '507f1f77bcf86cd799439011',
            name: 'Amoxicillin 500mg',
            generic: 'Amoxicillin',
            price: 25.50,
            quantity: 1,
            category: 'Antibiotics'
          }
        ],
        subtotal: 25.50,
        discount: 0.00,
        total: 25.50,
        status: 'completed',
        createdBy: req.user.fullName,
        createdByRole: req.user.role,
        completedBy: 'Dawit Tesfaye',
        completedAt: new Date('2026-04-22T09:20:00Z'),
        paymentMethod: 'cash',
        amountReceived: 30.00,
        change: 4.50
      },
      {
        customerName: 'Yohannes Mekuria',
        customerPhone: '+251955678901',
        items: [
          {
            medicineId: '507f1f77bcf86cd799439013',
            name: 'Metformin 850mg',
            generic: 'Metformin HCl',
            price: 15.75,
            quantity: 2,
            category: 'Antidiabetics'
          },
          {
            medicineId: '507f1f77bcf86cd799439014',
            name: 'Atorvastatin 20mg',
            generic: 'Atorvastatin Calcium',
            price: 32.00,
            quantity: 1,
            category: 'Cardiovascular'
          }
        ],
        subtotal: 63.50,
        discount: 3.50,
        total: 60.00,
        status: 'completed',
        createdBy: req.user.fullName,
        createdByRole: req.user.role,
        completedBy: 'Alemayehu Tadesse',
        completedAt: new Date('2026-04-21T11:10:00Z'),
        paymentMethod: 'card',
        amountReceived: 60.00,
        change: 0.00
      }
    ];

    const createdOrders = await Order.insertMany(sampleOrders);
    
    // Calculate summary
    const totalRevenue = sampleOrders.reduce((sum, order) => sum + order.total, 0);
    const paymentBreakdown = sampleOrders.reduce((acc, order) => {
      acc[order.paymentMethod] = (acc[order.paymentMethod] || 0) + order.total;
      return acc;
    }, {});
    
    res.json({
      message: 'Sample orders created successfully',
      count: createdOrders.length,
      totalRevenue,
      paymentBreakdown,
      orders: createdOrders
    });
  } catch (error) {
    console.error('❌ Error creating sample orders:', error);
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
