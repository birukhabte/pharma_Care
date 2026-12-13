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
    audit_logs: ['read'],
    wholesaler_dashboard: ['read'],
    wholesaler_finance: ['create', 'read', 'update'],
    wholesaler_reports: ['read', 'export'],
    wholesaler_orders: ['read'],
    wholesaler_customers: ['read'],
    wholesaler_purchases: ['read']
  },

  // Wholesaler Owner - Full control of own wholesaler tenant
  wholesaler_owner: {
    wholesaler_dashboard: ['read'],
    wholesaler_profile: ['read', 'update'],
    wholesaler_catalog: ['create', 'read', 'update', 'delete'],
    wholesaler_pricing: ['create', 'read', 'update', 'delete'],
    wholesaler_inventory: ['create', 'read', 'update', 'delete'],
    wholesaler_customers: ['create', 'read', 'update', 'delete'],
    wholesaler_orders: ['create', 'read', 'update', 'approve'],
    wholesaler_suppliers: ['create', 'read', 'update', 'delete'],
    wholesaler_purchases: ['create', 'read', 'update', 'approve'],
    wholesaler_deliveries: ['create', 'read', 'update'],
    wholesaler_finance: ['create', 'read', 'update'],
    wholesaler_returns: ['create', 'read', 'update', 'approve'],
    wholesaler_reports: ['read', 'export'],
    wholesaler_staff: ['create', 'read', 'update', 'delete']
  },

  // Warehouse Manager - Warehouses, inventory, purchasing, deliveries
  warehouse_manager: {
    wholesaler_dashboard: ['read'],
    wholesaler_catalog: ['read'],
    wholesaler_inventory: ['create', 'read', 'update', 'delete'],
    wholesaler_suppliers: ['create', 'read', 'update'],
    wholesaler_purchases: ['create', 'read', 'update', 'approve'],
    wholesaler_deliveries: ['create', 'read', 'update'],
    wholesaler_returns: ['read', 'update'],
    wholesaler_reports: ['read']
  },

  // Inventory Officer - Stock & batch operations only
  inventory_officer: {
    wholesaler_dashboard: ['read'],
    wholesaler_catalog: ['read'],
    wholesaler_inventory: ['create', 'read', 'update'],
    wholesaler_purchases: ['read', 'update'],
    wholesaler_returns: ['read', 'update'],
    wholesaler_reports: ['read']
  },

  // Sales Officer - Customers, catalog, pricing, orders
  sales_officer: {
    wholesaler_dashboard: ['read'],
    wholesaler_catalog: ['create', 'read', 'update', 'delete'],
    wholesaler_pricing: ['create', 'read', 'update', 'delete'],
    wholesaler_customers: ['create', 'read', 'update'],
    wholesaler_orders: ['create', 'read', 'update'],
    wholesaler_reports: ['read']
  },

  // Order Manager - Order lifecycle & returns
  order_manager: {
    wholesaler_dashboard: ['read'],
    wholesaler_catalog: ['read'],
    wholesaler_customers: ['read'],
    wholesaler_orders: ['create', 'read', 'update', 'approve'],
    wholesaler_deliveries: ['create', 'read', 'update'],
    wholesaler_returns: ['read', 'update', 'approve'],
    wholesaler_reports: ['read']
  },

  // Delivery Manager - Dispatch & delivery tracking
  delivery_manager: {
    wholesaler_dashboard: ['read'],
    wholesaler_orders: ['read'],
    wholesaler_deliveries: ['create', 'read', 'update'],
    wholesaler_reports: ['read']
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

const Wholesaler = require('../models/Wholesaler');

const requireAccountType = (...allowedTypes) => {
  return (req, res, next) => {
    const accountType = req.user?.accountType || 'PHARMACY';
    if (!allowedTypes.includes(accountType)) {
      return res.status(403).json({
        error: 'Forbidden - Account type not allowed',
        required: allowedTypes,
        current: accountType
      });
    }
    next();
  };
};

const requireWholesaler = ({ requireApproved = true } = {}) => {
  return async (req, res, next) => {
    try {
      if ((req.user?.accountType || 'PHARMACY') !== 'WHOLESALER' || !req.user?.wholesalerId) {
        return res.status(403).json({ error: 'Forbidden - Wholesaler account required' });
      }
      const wholesaler = await Wholesaler.findById(req.user.wholesalerId).lean();
      if (!wholesaler) {
        return res.status(404).json({ error: 'Wholesaler profile not found' });
      }
      if (requireApproved && wholesaler.status !== 'APPROVED') {
        return res.status(403).json({
          error: `Wholesaler account is ${wholesaler.status}. Approval is required for this operation.`,
          wholesalerStatus: wholesaler.status
        });
      }
      req.wholesaler = wholesaler;
      next();
    } catch (err) {
      res.status(500).json({ error: 'Failed to verify wholesaler tenant' });
    }
  };
};

module.exports = {
  PERMISSIONS,
  hasPermission,
  checkPermission,
  requireRole,
  requireAccountType,
  requireWholesaler
};
// Commit on 2024-06-10 at 12:7
// Commit on 2024-06-11 at 18:20
// Commit on 2024-06-1 at 16:36
// Commit on 2024-06-3 at 13:0
// Commit on 2024-06-16 at 11:54
