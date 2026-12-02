const express = require('express');
const router = express.Router();
const Expense = require('../models/Expense');
const authenticate = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');

// Get expenses with optional date/category filtering
router.get('/', authenticate, checkPermission('reports', 'read'), async (req, res) => {
  try {
    const { startDate, endDate, category, paymentMethod } = req.query;
    const query = {};
    if (category && category !== 'all') query.category = category;
    if (paymentMethod && paymentMethod !== 'all') query.paymentMethod = paymentMethod;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(`${String(startDate).split('T')[0]}T00:00:00.000Z`);
      if (endDate) query.date.$lte = new Date(`${String(endDate).split('T')[0]}T23:59:59.999Z`);
    }

    const expenses = await Expense.find(query).sort({ date: -1, createdAt: -1 }).lean();
    res.json({ expenses, total: expenses.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create expense
router.post('/', authenticate, checkPermission('reports', 'export'), async (req, res) => {
  try {
    const { title, category, amount, date, paymentMethod, reference, notes } = req.body;
    if (!title || !String(title).trim()) {
      return res.status(400).json({ message: 'Expense title is required' });
    }
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount < 0) {
      return res.status(400).json({ message: 'Valid non-negative expense amount is required' });
    }

    const expense = new Expense({
      title: String(title).trim(),
      category: category || 'other',
      amount: numericAmount,
      date: date ? new Date(date) : new Date(),
      paymentMethod: paymentMethod || 'cash',
      reference: reference ? String(reference).trim() : '',
      notes: notes ? String(notes).trim() : '',
      createdBy: req.user?.fullName || req.user?.email || 'System'
    });
    const saved = await expense.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Delete expense
router.delete('/:id', authenticate, checkPermission('reports', 'export'), async (req, res) => {
  try {
    const deleted = await Expense.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Expense not found' });
    }
    res.json({ message: 'Expense deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;

