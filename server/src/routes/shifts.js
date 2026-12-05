const express = require('express');
const router = express.Router();
const CashShift = require('../models/CashShift');
const Order = require('../models/Order');
const authenticate = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');

// Get current open shift for logged-in user
router.get('/current', authenticate, checkPermission('sales', 'read'), async (req, res) => {
  try {
    const shift = await CashShift.findOne({ cashierId: req.user.id, status: 'open' }).lean();
    res.json({ shift: shift || null });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// List shifts
router.get('/', authenticate, checkPermission('sales', 'read'), async (req, res) => {
  try {
    const shifts = await CashShift.find({}).sort({ openedAt: -1 }).limit(50).lean();
    res.json({ shifts });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Open a new cash shift
router.post('/open', authenticate, checkPermission('sales', 'create'), async (req, res) => {
  try {
    const existing = await CashShift.findOne({ cashierId: req.user.id, status: 'open' });
    if (existing) {
      return res.status(400).json({ message: 'You already have an open shift' });
    }
    const openingBalance = Number(req.body?.openingBalance ?? 0);
    if (!Number.isFinite(openingBalance) || openingBalance < 0) {
      return res.status(400).json({ message: 'Valid non-negative openingBalance is required' });
    }
    const shift = await CashShift.create({
      cashierId: req.user.id,
      cashierName: req.user.fullName || req.user.email,
      openingBalance,
      expectedCash: openingBalance,
      notes: req.body?.notes ? String(req.body.notes).trim() : '',
    });
    res.status(201).json(shift);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Close open cash shift and reconcile cash
router.post('/close', authenticate, checkPermission('sales', 'create'), async (req, res) => {
  try {
    const shift = await CashShift.findOne({ cashierId: req.user.id, status: 'open' });
    if (!shift) {
      return res.status(404).json({ message: 'No open shift found' });
    }
    const closingBalance = Number(req.body?.closingBalance);
    if (!Number.isFinite(closingBalance) || closingBalance < 0) {
      return res.status(400).json({ message: 'Valid non-negative closingBalance is required' });
    }

    const now = new Date();
    const cashOrders = await Order.find({
      status: 'completed',
      paymentMethod: 'cash',
      completedAt: { $gte: shift.openedAt, $lte: now },
      completedBy: shift.cashierName,
    }).select('total').lean();

    const cashTotal = cashOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const expectedCash = Number(shift.openingBalance) + cashTotal;
    const variance = closingBalance - expectedCash;

    shift.closedAt = now;
    shift.expectedCash = expectedCash;
    shift.closingBalance = closingBalance;
    shift.variance = variance;
    if (req.body?.notes) shift.notes = String(req.body.notes).trim();
    shift.status = 'closed';
    await shift.save();

    res.json(shift);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;

