const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authMiddleware = async (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id)
      .select('role status fullName email accountType wholesalerId pharmacyName')
      .lean();
    if (!user || user.status !== 'active') {
      return res.status(401).json({ error: 'Account is inactive or no longer exists.' });
    }
    req.user = {
      id: decoded.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
      accountType: user.accountType || 'PHARMACY',
      wholesalerId: user.wholesalerId ? String(user.wholesalerId) : null,
      pharmacyName: user.pharmacyName || ''
    };
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token.' });
  }
};

module.exports = authMiddleware;
// Commit on 2024-06-17 at 18:57
// Commit on 2024-06-22 at 12:21
// Commit on 2024-06-26 at 12:30
// Commit on 2024-06-4 at 14:0
