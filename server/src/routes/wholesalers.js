const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Wholesaler = require('../models/Wholesaler');
const Notification = require('../models/Notification');
const authMiddleware = require('../middleware/auth');
const { checkPermission, requireWholesaler } = require('../middleware/rbac');
const withTransaction = require('../utils/withTransaction');
const { logAudit } = require('../utils/auditLogger');

const router = express.Router();

const WHOLESALER_STAFF_ROLES = [
  'warehouse_manager',
  'inventory_officer',
  'sales_officer',
  'order_manager',
  'accountant',
  'delivery_manager'
];

// Public: Wholesaler Registration
router.post(
  '/register',
  [
    body('businessName').trim().notEmpty().withMessage('Business name is required'),
    body('registrationNumber').trim().notEmpty().withMessage('Business registration number is required'),
    body('wholesaleLicenseNumber').trim().notEmpty().withMessage('Wholesale license number is required'),
    body('tinNumber').trim().notEmpty().withMessage('TIN number is required'),
    body('businessEmail').isEmail().normalizeEmail().withMessage('Valid business email is required'),
    body('businessPhone').trim().notEmpty().withMessage('Business phone is required'),
    body('address').trim().notEmpty().withMessage('Physical address is required'),
    body('region').trim().notEmpty().withMessage('Region is required'),
    body('city').trim().notEmpty().withMessage('City is required'),
    body('contactPerson').trim().notEmpty().withMessage('Contact person is required'),
    body('ownerFullName').trim().notEmpty().withMessage('Owner full name is required'),
    body('ownerEmail').isEmail().normalizeEmail().withMessage('Valid owner email is required'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0]?.msg || 'Validation failed', errors: errors.array() });
      }

      const {
        businessName,
        registrationNumber,
        wholesaleLicenseNumber,
        tinNumber,
        businessEmail,
        businessPhone,
        address,
        region,
        city,
        contactPerson,
        licenseDocument,
        supportingDocuments,
        logo,
        ownerFullName,
        ownerEmail,
        password
      } = req.body;

      const existingUser = await User.findOne({ email: ownerEmail.toLowerCase() }).lean();
      if (existingUser) {
        return res.status(409).json({ error: 'An account with this owner email already exists' });
      }

      const existingWholesaler = await Wholesaler.findOne({
        $or: [
          { registrationNumber: registrationNumber.trim() },
          { wholesaleLicenseNumber: wholesaleLicenseNumber.trim() },
          { tinNumber: tinNumber.trim() }
        ]
      }).lean();
      if (existingWholesaler) {
        return res.status(409).json({
          error: 'A wholesaler with this registration number, license number, or TIN already exists'
        });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const { user, wholesaler } = await withTransaction(async (session) => {
        const userId = new mongoose.Types.ObjectId();
        const wholesalerId = new mongoose.Types.ObjectId();

        const [createdUser] = await User.create([{
          _id: userId,
          email: ownerEmail.toLowerCase(),
          password: hashedPassword,
          fullName: ownerFullName.trim(),
          phone: businessPhone.trim(),
          pharmacyName: businessName.trim(),
          accountType: 'WHOLESALER',
          wholesalerId,
          role: 'wholesaler_owner',
          status: 'active'
        }], session ? { session } : {});

        const [createdWholesaler] = await Wholesaler.create([{
          _id: wholesalerId,
          ownerUserId: userId,
          businessName: businessName.trim(),
          registrationNumber: registrationNumber.trim(),
          wholesaleLicenseNumber: wholesaleLicenseNumber.trim(),
          tinNumber: tinNumber.trim(),
          businessEmail: businessEmail.toLowerCase(),
          businessPhone: businessPhone.trim(),
          address: address.trim(),
          region: region.trim(),
          city: city.trim(),
          contactPerson: contactPerson.trim(),
          licenseDocument: licenseDocument || null,
          supportingDocuments: Array.isArray(supportingDocuments) ? supportingDocuments : [],
          logo: logo || '',
          status: 'PENDING'
        }], session ? { session } : {});

        return { user: createdUser, wholesaler: createdWholesaler };
      });

      // Notify platform admins of new wholesaler registration
      const admins = await User.find({ role: 'admin', status: 'active', accountType: { $ne: 'WHOLESALER' } })
        .select('_id')
        .lean();
      if (admins.length > 0) {
        await Notification.insertMany(
          admins.map((a) => ({
            userId: a._id,
            type: 'info',
            category: 'user',
            title: 'New Wholesaler Application',
            message: `${wholesaler.businessName} (${wholesaler.city}, ${wholesaler.region}) applied for wholesaler verification.`,
            link: '/admin/wholesalers',
            priority: 'high',
            metadata: { wholesalerId: wholesaler._id }
          }))
        );
      }

      await logAudit({
        userId: user._id,
        userName: user.fullName,
        action: 'create',
        entity: 'Wholesaler',
        entityId: wholesaler._id,
        changes: { after: { businessName: wholesaler.businessName, status: wholesaler.status } },
        req
      });

      const token = jwt.sign(
        {
          id: user._id,
          email: user.email,
          role: user.role,
          fullName: user.fullName,
          accountType: 'WHOLESALER',
          wholesalerId: String(wholesaler._id)
        },
        process.env.JWT_SECRET,
        { expiresIn: '30d' }
      );

      res.status(201).json({
        token,
        user: {
          id: user._id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
          accountType: 'WHOLESALER',
          wholesalerId: String(wholesaler._id),
          wholesalerStatus: wholesaler.status,
          wholesalerName: wholesaler.businessName
        },
        wholesaler
      });
    } catch (error) {
      console.error('Wholesaler registration error:', error);
      res.status(500).json({ error: 'Failed to register wholesaler' });
    }
  }
);

// Authenticated Wholesaler: Get own profile (allowed even while PENDING/REJECTED)
router.get(
  '/profile',
  authMiddleware,
  requireWholesaler({ requireApproved: false }),
  async (req, res) => {
    res.json({ wholesaler: req.wholesaler });
  }
);

// Wholesaler Owner: Update profile / resubmit if rejected
router.put(
  '/profile',
  authMiddleware,
  requireWholesaler({ requireApproved: false }),
  checkPermission('wholesaler_profile', 'update'),
  [
    body('businessName').optional().trim().notEmpty(),
    body('businessEmail').optional().isEmail().normalizeEmail(),
    body('businessPhone').optional().trim().notEmpty(),
    body('address').optional().trim().notEmpty(),
    body('region').optional().trim().notEmpty(),
    body('city').optional().trim().notEmpty(),
    body('contactPerson').optional().trim().notEmpty()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0]?.msg || 'Validation failed', errors: errors.array() });
      }

      const allowedFields = [
        'businessName',
        'businessEmail',
        'businessPhone',
        'address',
        'region',
        'city',
        'contactPerson',
        'licenseDocument',
        'supportingDocuments',
        'logo',
        'settings'
      ];

      const updates = {};
      for (const field of allowedFields) {
        if (req.body[field] !== undefined) {
          updates[field] = req.body[field];
        }
      }

      // If rejected and owner updates/resubmits, move back to PENDING
      if (req.wholesaler.status === 'REJECTED' && req.body.resubmit) {
        updates.status = 'PENDING';
        updates.rejectionReason = '';
      }

      const updated = await Wholesaler.findByIdAndUpdate(
        req.wholesaler._id,
        { $set: updates },
        { new: true }
      ).lean();

      await logAudit({
        userId: req.user.id,
        userName: req.user.fullName,
        action: 'update',
        entity: 'Wholesaler',
        entityId: req.wholesaler._id,
        changes: { before: req.wholesaler, after: updated },
        req
      });

      res.json({ wholesaler: updated });
    } catch (error) {
      console.error('Update wholesaler profile error:', error);
      res.status(500).json({ error: 'Failed to update wholesaler profile' });
    }
  }
);

// Wholesaler Staff Management (tenant-isolated)
router.get(
  '/staff',
  authMiddleware,
  requireWholesaler({ requireApproved: true }),
  checkPermission('wholesaler_staff', 'read'),
  async (req, res) => {
    try {
      const staff = await User.find({
        accountType: 'WHOLESALER',
        wholesalerId: req.wholesaler._id
      })
        .select('-password -resetPasswordCode -resetPasswordExpires')
        .sort({ createdAt: -1 })
        .lean();
      res.json({ staff });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch wholesaler staff' });
    }
  }
);

router.post(
  '/staff',
  authMiddleware,
  requireWholesaler({ requireApproved: true }),
  checkPermission('wholesaler_staff', 'create'),
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('fullName').trim().notEmpty().withMessage('Full name is required'),
    body('role').isIn(WHOLESALER_STAFF_ROLES).withMessage('Invalid wholesaler staff role')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0]?.msg || 'Validation failed', errors: errors.array() });
      }

      const { email, password, fullName, phone, role } = req.body;
      const existing = await User.findOne({ email: email.toLowerCase() }).lean();
      if (existing) {
        return res.status(409).json({ error: 'Email already registered' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const staffUser = await User.create({
        email: email.toLowerCase(),
        password: hashedPassword,
        fullName: fullName.trim(),
        phone: phone ? phone.trim() : '',
        pharmacyName: req.wholesaler.businessName,
        accountType: 'WHOLESALER',
        wholesalerId: req.wholesaler._id,
        role,
        status: 'active'
      });

      await logAudit({
        userId: req.user.id,
        userName: req.user.fullName,
        action: 'create',
        entity: 'WholesalerStaff',
        entityId: staffUser._id,
        changes: { after: { email: staffUser.email, role: staffUser.role } },
        req
      });

      const safeUser = staffUser.toObject();
      delete safeUser.password;
      res.status(201).json({ staff: safeUser });
    } catch (error) {
      res.status(500).json({ error: 'Failed to create staff member' });
    }
  }
);

router.patch(
  '/staff/:id',
  authMiddleware,
  requireWholesaler({ requireApproved: true }),
  checkPermission('wholesaler_staff', 'update'),
  async (req, res) => {
    try {
      const target = await User.findOne({
        _id: req.params.id,
        accountType: 'WHOLESALER',
        wholesalerId: req.wholesaler._id
      });
      if (!target) {
        return res.status(404).json({ error: 'Staff member not found' });
      }
      if (target.role === 'wholesaler_owner' && req.body.status === 'inactive') {
        return res.status(400).json({ error: 'Cannot deactivate wholesaler owner' });
      }
      if (req.body.role && !WHOLESALER_STAFF_ROLES.includes(req.body.role) && target.role !== 'wholesaler_owner') {
        return res.status(400).json({ error: 'Invalid wholesaler staff role' });
      }
      if (req.body.fullName) target.fullName = req.body.fullName.trim();
      if (req.body.phone !== undefined) target.phone = req.body.phone;
      if (req.body.role && target.role !== 'wholesaler_owner') target.role = req.body.role;
      if (req.body.status && ['active', 'inactive'].includes(req.body.status)) target.status = req.body.status;
      await target.save();

      const safeUser = target.toObject();
      delete safeUser.password;
      res.json({ staff: safeUser });
    } catch (error) {
      res.status(500).json({ error: 'Failed to update staff member' });
    }
  }
);

// Wholesaler Dashboard (real backend aggregations)
router.get(
  '/dashboard',
  authMiddleware,
  requireWholesaler({ requireApproved: true }),
  checkPermission('wholesaler_dashboard', 'read'),
  async (req, res) => {
    try {
      const wholesalerId = new mongoose.Types.ObjectId(req.wholesaler._id);
      const { startDate, endDate } = req.query;

      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const dateFilter = {};
      if (startDate) dateFilter.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        dateFilter.$lte = end;
      }

      const loadModel = (name) => {
        try {
          return mongoose.model(name);
        } catch {
          return null;
        }
      };

      const WholesaleProduct = loadModel('WholesaleProduct');
      const WholesaleBatch = loadModel('WholesaleBatch');
      const WholesaleCustomer = loadModel('WholesaleCustomer');
      const WholesaleOrder = loadModel('WholesaleOrder');
      const WholesaleInvoice = loadModel('WholesaleInvoice');
      const WholesalePayment = loadModel('WholesalePayment');

      const expiryThresholdDays = req.wholesaler.settings?.expiryAlertDays || 90;
      const expiryCutoff = new Date(now.getTime() + expiryThresholdDays * 24 * 60 * 60 * 1000);
      const lowStockThreshold = req.wholesaler.settings?.lowStockThreshold || 20;

      const [
        productStats,
        batchStats,
        totalCustomers,
        orderCounts,
        todaySalesAgg,
        monthSalesAgg,
        outstandingAgg,
        salesTrendAgg,
        topMedicinesAgg,
        recentOrders,
        recentTransactions,
        lowStockAlerts,
        expiryAlerts
      ] = await Promise.all([
        WholesaleProduct
          ? WholesaleProduct.aggregate([
              { $match: { wholesalerId, status: { $ne: 'archived' } } },
              {
                $group: {
                  _id: null,
                  totalProducts: { $sum: 1 },
                  activeProducts: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
                  totalInventoryQty: { $sum: '$availableQty' },
                  lowStockProducts: {
                    $sum: {
                      $cond: [
                        { $and: [{ $gt: ['$availableQty', 0] }, { $lte: ['$availableQty', lowStockThreshold] }] },
                        1,
                        0
                      ]
                    }
                  },
                  outOfStockProducts: { $sum: { $cond: [{ $lte: ['$availableQty', 0] }, 1, 0] } }
                }
              }
            ])
          : [],
        WholesaleBatch
          ? WholesaleBatch.aggregate([
              { $match: { wholesalerId, availableQty: { $gt: 0 } } },
              {
                $group: {
                  _id: null,
                  expiringProducts: {
                    $sum: {
                      $cond: [
                        { $and: [{ $gt: ['$expiryDate', now] }, { $lte: ['$expiryDate', expiryCutoff] }] },
                        1,
                        0
                      ]
                    }
                  },
                  expiredProducts: { $sum: { $cond: [{ $lte: ['$expiryDate', now] }, 1, 0] } }
                }
              }
            ])
          : [],
        WholesaleCustomer ? WholesaleCustomer.countDocuments({ wholesalerId, status: 'approved' }) : 0,
        WholesaleOrder
          ? WholesaleOrder.aggregate([
              { $match: { wholesalerId, ...(Object.keys(dateFilter).length ? { createdAt: dateFilter } : {}) } },
              { $group: { _id: '$status', count: { $sum: 1 } } }
            ])
          : [],
        WholesaleOrder
          ? WholesaleOrder.aggregate([
              {
                $match: {
                  wholesalerId,
                  createdAt: { $gte: startOfToday },
                  status: { $nin: ['CANCELLED', 'REJECTED'] }
                }
              },
              { $group: { _id: null, total: { $sum: '$totalAmount' } } }
            ])
          : [],
        WholesaleOrder
          ? WholesaleOrder.aggregate([
              {
                $match: {
                  wholesalerId,
                  createdAt: { $gte: startOfMonth },
                  status: { $nin: ['CANCELLED', 'REJECTED'] }
                }
              },
              { $group: { _id: null, total: { $sum: '$totalAmount' } } }
            ])
          : [],
        WholesaleInvoice
          ? WholesaleInvoice.aggregate([
              { $match: { wholesalerId, invoiceType: 'CUSTOMER', status: { $in: ['UNPAID', 'PARTIALLY_PAID', 'OVERDUE'] } } },
              { $group: { _id: null, total: { $sum: '$balanceDue' } } }
            ])
          : [],
        WholesaleOrder
          ? WholesaleOrder.aggregate([
              {
                $match: {
                  wholesalerId,
                  status: { $nin: ['CANCELLED', 'REJECTED'] },
                  createdAt: Object.keys(dateFilter).length
                    ? dateFilter
                    : { $gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) }
                }
              },
              {
                $group: {
                  _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                  sales: { $sum: '$totalAmount' },
                  orders: { $sum: 1 }
                }
              },
              { $sort: { _id: 1 } }
            ])
          : [],
        WholesaleOrder
          ? WholesaleOrder.aggregate([
              { $match: { wholesalerId, status: { $nin: ['CANCELLED', 'REJECTED'] } } },
              { $unwind: '$items' },
              {
                $group: {
                  _id: '$items.medicineName',
                  quantity: { $sum: '$items.quantity' },
                  revenue: { $sum: '$items.lineTotal' }
                }
              },
              { $sort: { revenue: -1 } },
              { $limit: 7 }
            ])
          : [],
        WholesaleOrder
          ? WholesaleOrder.find({ wholesalerId })
              .sort({ createdAt: -1 })
              .limit(6)
              .select('orderNumber pharmacyName totalAmount status paymentStatus createdAt')
              .lean()
          : [],
        WholesalePayment
          ? WholesalePayment.find({ wholesalerId })
              .sort({ createdAt: -1 })
              .limit(6)
              .select('paymentReference direction amount paymentMethod status createdAt')
              .lean()
          : [],
        WholesaleProduct
          ? WholesaleProduct.find({ wholesalerId, status: 'active', availableQty: { $lte: lowStockThreshold } })
              .populate('medicineId', 'name genericName strength dosageForm')
              .sort({ availableQty: 1 })
              .limit(8)
              .lean()
          : [],
        WholesaleBatch
          ? WholesaleBatch.find({
              wholesalerId,
              availableQty: { $gt: 0 },
              expiryDate: { $lte: expiryCutoff }
            })
              .populate('medicineId', 'name genericName')
              .sort({ expiryDate: 1 })
              .limit(8)
              .lean()
          : []
      ]);

      const pStat = productStats[0] || {};
      const bStat = batchStats[0] || {};
      const orderMap = Object.fromEntries((orderCounts || []).map((o) => [o._id, o.count]));

      res.json({
        metrics: {
          totalProducts: pStat.totalProducts || 0,
          activeProducts: pStat.activeProducts || 0,
          totalInventoryQty: pStat.totalInventoryQty || 0,
          lowStockProducts: pStat.lowStockProducts || 0,
          outOfStockProducts: pStat.outOfStockProducts || 0,
          expiringProducts: bStat.expiringProducts || 0,
          expiredProducts: bStat.expiredProducts || 0,
          totalPharmacyCustomers: totalCustomers || 0,
          pendingOrders: orderMap.PENDING || 0,
          confirmedOrders: orderMap.CONFIRMED || 0,
          awaitingDeliveryOrders: (orderMap.PROCESSING || 0) + (orderMap.PACKED || 0) + (orderMap.DISPATCHED || 0),
          completedOrders: (orderMap.DELIVERED || 0) + (orderMap.COMPLETED || 0),
          todaySales: todaySalesAgg[0]?.total || 0,
          monthlySales: monthSalesAgg[0]?.total || 0,
          outstandingPayments: outstandingAgg[0]?.total || 0
        },
        charts: {
          salesTrends: salesTrendAgg.map((d) => ({ date: d._id, sales: d.sales, orders: d.orders })),
          topSellingMedicines: topMedicinesAgg.map((m) => ({
            name: m._id || 'Unknown',
            quantity: m.quantity,
            revenue: m.revenue
          })),
          inventoryStatus: {
            inStock: Math.max(0, (pStat.activeProducts || 0) - (pStat.lowStockProducts || 0) - (pStat.outOfStockProducts || 0)),
            lowStock: pStat.lowStockProducts || 0,
            outOfStock: pStat.outOfStockProducts || 0,
            expiring: bStat.expiringProducts || 0
          }
        },
        recentOrders,
        recentTransactions,
        lowStockAlerts,
        expiryAlerts
      });
    } catch (error) {
      console.error('Wholesaler dashboard error:', error);
      res.status(500).json({ error: 'Failed to load wholesaler dashboard' });
    }
  }
);

module.exports = router;

