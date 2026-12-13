const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');

const router = express.Router();

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required')
  ],
  async (req, res) => {
    try {
      console.log('🔐 Login attempt:', { email: req.body.email, timestamp: new Date().toISOString() });
      
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        console.log('❌ Validation errors:', errors.array());
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password } = req.body;
      const user = await User.findOne({ email });

      if (!user) {
        console.log('❌ User not found:', email);
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      if (user.status !== 'active') {
        return res.status(403).json({ error: 'Account is inactive. Please contact an administrator.' });
      }

      const validPassword = await bcrypt.compare(password, user.password);
      if (!validPassword) {
        console.log('❌ Invalid password for:', email);
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      
      console.log('✅ Password valid, generating token...');

      // Update last login
      user.lastLogin = new Date();
      await user.save();

      let wholesalerInfo = null;
      if (user.accountType === 'WHOLESALER' && user.wholesalerId) {
        const Wholesaler = require('../models/Wholesaler');
        wholesalerInfo = await Wholesaler.findById(user.wholesalerId)
          .select('businessName status rejectionReason suspensionReason')
          .lean();
      }

      const token = jwt.sign(
        {
          id: user._id,
          email: user.email,
          role: user.role,
          fullName: user.fullName,
          accountType: user.accountType || 'PHARMACY',
          wholesalerId: user.wholesalerId ? String(user.wholesalerId) : null
        },
        process.env.JWT_SECRET,
        { expiresIn: '30d' }
      );

      console.log('✅ Login successful for:', user.email);
      
      res.json({
        token,
        user: {
          id: user._id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
          pharmacyName: user.pharmacyName,
          accountType: user.accountType || 'PHARMACY',
          wholesalerId: user.wholesalerId ? String(user.wholesalerId) : null,
          wholesalerStatus: wholesalerInfo?.status || null,
          wholesalerName: wholesalerInfo?.businessName || null
        }
      });
    } catch (error) {
      console.log('❌ Server error during login:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

router.post(
  '/register',
  authMiddleware,
  requireRole('admin'),
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('fullName').notEmpty().withMessage('Full name is required'),
    body('pharmacyName').notEmpty().withMessage('Pharmacy name is required'),
    body('role')
      .isIn(['admin', 'pharmacist', 'inventory_manager', 'cashier'])
      .withMessage('Valid role is required')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password, fullName, pharmacyName, role } = req.body;

      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ error: 'Email already registered' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const newUser = new User({
        email,
        password: hashedPassword,
        fullName,
        pharmacyName,
        role
      });

      await newUser.save();

      const token = jwt.sign(
        { id: newUser._id, email: newUser.email, role: newUser.role, fullName: newUser.fullName },
        process.env.JWT_SECRET,
        { expiresIn: '30d' }
      );

      res.status(201).json({
        token,
        user: {
          id: newUser._id,
          email: newUser.email,
          fullName: newUser.fullName,
          role: newUser.role,
          pharmacyName: newUser.pharmacyName
        }
      });
    } catch (error) {
      res.status(500).json({ error: 'Server error' });
    }
  }
);

router.post(
  '/forgot-password',
  [body('email').isEmail().withMessage('Valid email is required')],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: 'Please enter a valid email address' });
      }

      const email = String(req.body.email).trim().toLowerCase();
      const user = await User.findOne({ email });

      if (!user) {
        return res.status(404).json({ error: 'No account found with that email address' });
      }
      if (user.status !== 'active') {
        return res.status(403).json({ error: 'Account is inactive. Please contact an administrator.' });
      }

      const resetCode = String(crypto.randomInt(100000, 999999));
      const hashedCode = crypto.createHash('sha256').update(resetCode).digest('hex');

      user.resetPasswordCode = hashedCode;
      user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
      await user.save();

      console.log(`🔑 Password reset code generated for ${email}: ${resetCode}`);

      res.json({
        message: 'A 6-digit password reset code has been generated.',
        ...(process.env.NODE_ENV !== 'production' ? { devResetCode: resetCode } : {})
      });
    } catch (error) {
      console.error('❌ Forgot password error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

router.post(
  '/reset-password',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('code').isLength({ min: 6, max: 6 }).withMessage('6-digit reset code is required'),
    body('newPassword').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0]?.msg || 'Invalid input' });
      }

      const email = String(req.body.email).trim().toLowerCase();
      const code = String(req.body.code).trim();
      const newPassword = String(req.body.newPassword);

      const hashedCode = crypto.createHash('sha256').update(code).digest('hex');
      const user = await User.findOne({
        email,
        resetPasswordCode: hashedCode,
        resetPasswordExpires: { $gt: new Date() }
      });

      if (!user) {
        return res.status(400).json({ error: 'Invalid or expired reset code' });
      }

      user.password = await bcrypt.hash(newPassword, 10);
      user.resetPasswordCode = undefined;
      user.resetPasswordExpires = undefined;
      await user.save();

      console.log(`✅ Password reset completed for ${email}`);
      res.json({ message: 'Password has been reset successfully. You can now sign in.' });
    } catch (error) {
      console.error('❌ Reset password error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

module.exports = router;
// Commit on 2024-06-4 at 16:2
// Commit on 2024-06-8 at 14:2
// Commit on 2024-06-18 at 11:39
