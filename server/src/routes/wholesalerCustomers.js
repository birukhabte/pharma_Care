const express = require('express');
const { body, validationResult } = require('express-validator');
const WholesaleCustomer = require('../models/WholesaleCustomer');
const WholesaleOrder = require('../models/WholesaleOrder');
const Notification = require('../models/Notification');
const authMiddleware = require('../middleware/auth');
const { checkPermission, requireWholesaler } = require('../middleware/rbac');

const router = express.Router();

router.use(authMiddleware, requireWholesaler({ requireApproved: true }));

// List pharmacy customers for this wholesaler
router.get('/', checkPermission('wholesaler_customers', 'read'), async (req, res) => {
  try {
    const { status, search } = req.query;
    const filter = { wholesalerId: req.wholesaler._id };
    if (status && status !== 'all') filter.status = status;
    if (search) {
      const rx = new RegExp(search, 'i');
      filter.$or = [{ pharmacyName: rx }, { contactPerson: rx }, { phone: rx }, { city: rx }];
    }
    const customers = await WholesaleCustomer.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ customers });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch pharmacy customers' });
  }
});

// Create / register a pharmacy customer manually
router.post(
  '/',
  checkPermission('wholesaler_customers', 'create'),
  [
    body('pharmacyName').trim().notEmpty().withMessage('Pharmacy name is required'),
    body('contactPerson').trim().notEmpty().withMessage('Contact person is required'),
    body('phone').trim().notEmpty().withMessage('Phone is required')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0]?.msg || 'Validation failed' });
      }
      const customer = await WholesaleCustomer.create({
        wholesalerId: req.wholesaler._id,
        pharmacyUserId: req.body.pharmacyUserId || null,
        pharmacyName: req.body.pharmacyName.trim(),
        registrationNumber: req.body.registrationNumber || '',
        licenseNumber: req.body.licenseNumber || '',
        contactPerson: req.body.contactPerson.trim(),
        phone: req.body.phone.trim(),
        email: req.body.email || '',
        address: req.body.address || '',
        region: req.body.region || '',
        city: req.body.city || '',
        status: req.body.status || 'approved',
        creditLimit: Number(req.body.creditLimit || 0),
        paymentTermsDays: Number(req.body.paymentTermsDays || 30),
        notes: req.body.notes || ''
      });
      res.status(201).json({ customer });
    } catch (error) {
      res.status(500).json({ error: 'Failed to create pharmacy customer' });
    }
  }
);

// Get customer detail + purchase history
router.get('/:id', checkPermission('wholesaler_customers', 'read'), async (req, res) => {
  try {
    const customer = await WholesaleCustomer.findOne({
      _id: req.params.id,
      wholesalerId: req.wholesaler._id
    }).lean();
    if (!customer) return res.status(404).json({ error: 'Customer not found' });

    const orders = await WholesaleOrder.find({
      wholesalerId: req.wholesaler._id,
      wholesaleCustomerId: customer._id
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    res.json({ customer, orders });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch customer details' });
  }
});

// Update customer status, credit limit, payment terms
router.patch('/:id', checkPermission('wholesaler_customers', 'update'), async (req, res) => {
  try {
    const customer = await WholesaleCustomer.findOne({
      _id: req.params.id,
      wholesalerId: req.wholesaler._id
    });
    if (!customer) return res.status(404).json({ error: 'Customer not found' });

    const allowed = ['status', 'creditLimit', 'paymentTermsDays', 'notes', 'licenseNumber', 'registrationNumber'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) customer[key] = req.body[key];
    }
    await customer.save();

    if (customer.pharmacyUserId && req.body.status) {
      await Notification.create({
        userId: customer.pharmacyUserId,
        type: req.body.status === 'approved' ? 'success' : 'warning',
        category: 'user',
        title: `Wholesaler Customer Status: ${req.body.status}`,
        message: `${req.wholesaler.businessName} updated your customer status to ${req.body.status}.`,
        link: '/marketplace'
      });
    }

    res.json({ customer });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update customer' });
  }
});

module.exports = router;

