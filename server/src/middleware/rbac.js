// Role-Based Access Control (RBAC) Middleware

const PERMISSIONS = {
  // Admin - Full control
  admin: {
    users: ['create', 'read', 'update', 'delete'],
    medicines: ['create', 'read', 'update', 'delete'],
    sales: ['create', 'read', 'update', 'delete'],
    reports: ['read', 'export'],
    suppliers: ['create', 'read', 'update', 'delete'],
    settings: ['read', 'update'],
    dashboard: ['read'],
    customers: ['create', 'read', 'update', 'delete'],
    prescriptions: ['create', 'read', 'update', 'delete'],
    inventory: ['create', 'read', 'update', 'delete'],
    purchase_orders: ['create', 'read', 'update', 'approve', 'delete'],
    audit_logs: ['read']
  },
  
  // Pharmacist - Daily operations
  pharmacist: {
    medicines: ['read'],
    sales: ['create', 'read'],
    reports: ['read'],
    dashboard: ['read'],
    customers: ['read'],
    prescriptions: ['create', 'read', 'update'],
    inventory: ['read']
  },
  
  // Inventory Manager - Stock management
  inventory_manager: {
    medicines: ['create', 'read', 'update'],
    sales: ['read'],
    reports: ['read', 'export'],
    suppliers: ['create', 'read', 'update'],
    dashboard: ['read'],
    inventory: ['create', 'read', 'update', 'delete'],
    purchase_orders: ['create', 'read', 'update']
  },
  
  // Cashier - Sales and checkout
  cashier: {
    medicines: ['read'],
    sales: ['create', 'read'],
    reports: [],
    dashboard: ['read'],
    customers: ['read'],
    inventory: ['read']
  },

  // Accountant - Financial reporting and auditing
  accountant: {
    reports: ['read', 'export'],
    sales: ['read'],
    suppliers: ['read'],
    purchase_orders: ['read'],
    dashboard: ['read'],
    customers: ['read'],
    inventory: ['read'],
    audit_logs: ['read']
  }
};

// Check if user has permission for a resource and action
const hasPermission = (role, resource, action) => {
  const rolePermissions = PERMISSIONS[role];
  if (!rolePermissions) return false;
  
  const resourcePermissions = rolePermissions[resource];
  if (!resourcePermissions) return false;
  
  return resourcePermissions.includes(action);
};

// Middleware to check permissions
const checkPermission = (resource, action) => {
  return (req, res, next) => {
    const userRole = req.user?.role;
    
    if (!userRole) {
      return res.status(401).json({ error: 'Unauthorized - No role found' });
    }
    
    if (!hasPermission(userRole, resource, action)) {
      return res.status(403).json({ 
        error: 'Forbidden - Insufficient permissions',
        required: `${resource}:${action}`,
        role: userRole
      });
    }
    
    next();
  };
};

// Middleware to restrict to specific roles
const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    const userRole = req.user?.role;
    
    if (!userRole) {
      return res.status(401).json({ error: 'Unauthorized - No role found' });
    }
    
    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({ 
        error: 'Forbidden - Role not allowed',
        required: allowedRoles,
        current: userRole
      });
    }
    
    next();
  };
};

module.exports = {
  PERMISSIONS,
  hasPermission,
  checkPermission,
  requireRole
};
// Commit on 2024-06-10 at 12:7
// Commit on 2024-06-11 at 18:20
// Commit on 2024-06-1 at 16:36
// Commit on 2024-06-3 at 13:0
// Commit on 2024-06-16 at 11:54
