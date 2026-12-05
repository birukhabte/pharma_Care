const AuditLog = require('../models/AuditLog');

/**
 * Best-effort non-blocking audit log writer. Never throws into caller flow.
 */
async function logAudit({ req, userId, userName, action, entity, entityId, changes, status = 'success', errorMessage }) {
  try {
    const resolvedUserId = userId || req?.user?.id;
    if (!resolvedUserId) return;
    await AuditLog.create({
      userId: resolvedUserId,
      userName: userName || req?.user?.fullName || req?.user?.email || 'System',
      action,
      entity,
      entityId: entityId ? String(entityId) : undefined,
      changes,
      ipAddress: req?.ip || req?.headers?.['x-forwarded-for'] || '',
      userAgent: req?.headers?.['user-agent'] || '',
      status,
      errorMessage,
      timestamp: new Date(),
    });
  } catch (err) {
    console.error('⚠️ AuditLog write failed:', err.message);
  }
}

module.exports = { logAudit };

