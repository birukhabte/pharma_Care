const express = require('express');
const mongoose = require('mongoose');
const { body, validationResult } = require('express-validator');
const Wholesaler = require('../models/Wholesaler');
const User = require('../models/User');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');
const Medicine = require('../models/Medicine');
const MedicineCatalogRequest = require('../models/MedicineCatalogRequest');
const authMiddleware = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const { logAudit } = require('../utils/auditLogger');

const router = express.Router();

router.use(authMiddleware, requireRole('admin'));

// Cross-wholesaler monitoring summary
router.get('/monitoring', async (req, res) => {
  try {
    const loadModel = (name) => {
      try {
        return mongoose.model(name);
      } catch {
        return null;
      }
    };

    const WholesaleProduct = loadModel('WholesaleProduct');
    const WholesaleOrder = loadModel('WholesaleOrder');
    const WholesalePayment = loadModel('WholesalePayment');

    const [statusCounts, totalProducts, orderStats, paymentStats, recentAudits] = await Promise.all([
      Wholesaler.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      WholesaleProduct ? WholesaleProduct.countDocuments({ status: { $ne: 'archived' } }) : 0,
      WholesaleOrder
        ? WholesaleOrder.aggregate([
            {
              $group: {
                _id: null,
                totalOrders: { $sum: 1 },
                totalVolume: {
                  $sum: {
                    $cond: [{ $not: [{ $in: ['$status', ['CANCELLED', 'REJECTED']] }] }, '$totalAmount', 0]
                  }
                }
              }
            }
          ])
        : [],
      WholesalePayment
        ? WholesalePayment.aggregate([
            { $match: { status: 'VERIFIED' } },
            { $group: { _id: null, totalVerifiedPayments: { $sum: '$amount' }, count: { $sum: 1 } } }
          ])
        : [],
      AuditLog.find({ entity: { $regex: /^Wholesal/i } })
        .sort({ timestamp: -1 })
        .limit(20)
        .lean()
    ]);

    const byStatus = Object.fromEntries(statusCounts.map((s) => [s._id, s.count]));
    res.json({
      summary: {
        totalWholesalers: Object.values(byStatus).reduce((a, b) => a + b, 0),
        byStatus,
        totalProducts,
        totalOrders: orderStats[0]?.totalOrders || 0,
        totalOrderVolume: orderStats[0]?.totalVolume || 0,
        totalVerifiedPayments: paymentStats[0]?.totalVerifiedPayments || 0
      },
      recentAudits
    });
  } catch (error) {
    console.error('Admin wholesaler monitoring error:', error);
    res.status(500).json({ error: 'Failed to load wholesaler monitoring data' });
  }
});

// List all wholesalers with filters & pagination
router.get('/', async (req, res) => {
  try {
    const { status, search, region, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status && status !== 'ALL') filter.status = status;
    if (region) filter.region = new RegExp(region, 'i');
    if (search) {
      const rx = new RegExp(search, 'i');
      filter.$or = [
        { businessName: rx },
        { registrationNumber: rx },
        { wholesaleLicenseNumber: rx },
        { tinNumber: rx },
        { city: rx }
      ];
    }

    const skip = (Math.max(1, Number(page)) - 1) * Number(limit);
    const [wholesalers, total] = await Promise.all([
      Wholesaler.find(filter)
        .populate('ownerUserId', 'fullName email phone status')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Wholesaler.countDocuments(filter)
    ]);

    res.json({
      wholesalers,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch wholesalers' });
  }
});

// Get single wholesaler detail + activity
router.get('/:id', async (req, res) => {
  try {
    const wholesaler = await Wholesaler.findById(req.params.id)
      .populate('ownerUserId', 'fullName email phone status lastLogin')
      .populate('reviewedBy', 'fullName email')
      .lean();
    if (!wholesaler) {
      return res.status(404).json({ error: 'Wholesaler not found' });
    }

    const staffCount = await User.countDocuments({ wholesalerId: wholesaler._id, accountType: 'WHOLESALER' });
    const recentLogs = await AuditLog.find({
      $or: [{ entityId: wholesaler._id }, { userId: wholesaler.ownerUserId?._id }]
    })
      .sort({ timestamp: -1 })
      .limit(15)
      .lean();

    res.json({ wholesaler, staffCount, recentLogs });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch wholesaler details' });
  }
});

// Approve / Review / Reject / Suspend / Reactivate wholesaler
router.patch(
  '/:id/status',
  [
    body('status')
      .isIn(['PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED'])
      .withMessage('Invalid wholesaler status'),
    body('reason').optional().trim()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0]?.msg || 'Validation failed' });
      }

      const { status, reason } = req.body;
      const wholesaler = await Wholesaler.findById(req.params.id);
      if (!wholesaler) {
        return res.status(404).json({ error: 'Wholesaler not found' });
      }

      if (status === 'REJECTED' && !reason) {
        return res.status(400).json({ error: 'Rejection reason is required' });
      }

      const previousStatus = wholesaler.status;
      wholesaler.status = status;
      wholesaler.reviewedBy = req.user.id;
      wholesaler.reviewedAt = new Date();

      if (status === 'APPROVED') {
        wholesaler.approvedAt = new Date();
        wholesaler.rejectionReason = '';
        wholesaler.suspensionReason = '';
      } else if (status === 'REJECTED') {
        wholesaler.rejectionReason = reason;
      } else if (status === 'SUSPENDED') {
        wholesaler.suspensionReason = reason || 'Suspended by platform administrator';
      }

      await wholesaler.save();

      await Notification.create({
        userId: wholesaler.ownerUserId,
        type: status === 'APPROVED' ? 'success' : status === 'REJECTED' || status === 'SUSPENDED' ? 'alert' : 'info',
        category: 'user',
        title: `Wholesaler Application ${status}`,
        message:
          status === 'APPROVED'
            ? `Your wholesaler account (${wholesaler.businessName}) has been approved. You can now publish products and receive orders.`
            : `Your wholesaler account status changed to ${status}.${reason ? ` Reason: ${reason}` : ''}`,
        link: '/wholesaler/profile',
        priority: 'high'
      });

      await logAudit({
        userId: req.user.id,
        userName: req.user.fullName,
        action: 'update',
        entity: 'Wholesaler',
        entityId: wholesaler._id,
        changes: { before: { status: previousStatus }, after: { status, reason } },
        req
      });

      res.json({ wholesaler });
    } catch (error) {
      console.error('Update wholesaler status error:', error);
      res.status(500).json({ error: 'Failed to update wholesaler status' });
    }
  }
);

// Shared Medicine Catalog Requests from Wholesalers
router.get('/medicine-requests/list', async (req, res) => {
  try {
    const requests = await MedicineCatalogRequest.find({})
      .populate('wholesalerId', 'businessName')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ requests });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load catalog requests' });
  }
});

router.patch('/medicine-requests/:id', async (req, res) => {
  try {
    const { status, rejectionReason } = req.body;
    const reqDoc = await MedicineCatalogRequest.findById(req.params.id);
    if (!reqDoc) return res.status(404).json({ error: 'Catalog request not found' });

    if (status === 'APPROVED') {
      const med = await Medicine.create({
        name: reqDoc.name,
        genericName: reqDoc.genericName,
        strength: reqDoc.strength,
        dosageForm: reqDoc.dosageForm,
        manufacturer: reqDoc.manufacturer || 'Unknown',
        category: reqDoc.category || 'General',
        schedule: reqDoc.schedule || 'H',
        controlled: Boolean(reqDoc.controlled),
        efdaRegistrationNumber: reqDoc.efdaRegistrationNumber || '',
        efdaExpiryDate: reqDoc.efdaExpiryDate || null,
        stockQty: 0
      });
      reqDoc.approvedMedicineId = med._id;
    } else if (status === 'REJECTED') {
      reqDoc.rejectionReason = rejectionReason || 'Rejected by administrator';
    }
    reqDoc.status = status;
    reqDoc.reviewedBy = req.user.id;
    await reqDoc.save();
    res.json({ request: reqDoc });
  } catch (error) {
    res.status(500).json({ error: 'Failed to review catalog request' });
  }
});

module.exports = router;

