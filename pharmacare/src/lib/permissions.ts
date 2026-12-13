// Frontend Role-Based Access Control

export type Role =
  | 'admin'
  | 'pharmacist'
  | 'inventory_manager'
  | 'cashier'
  | 'accountant'
  | 'wholesaler_owner'
  | 'warehouse_manager'
  | 'inventory_officer'
  | 'sales_officer'
  | 'order_manager'
  | 'delivery_manager';

export type Resource =
  | 'users'
  | 'medicines'
  | 'sales'
  | 'reports'
  | 'suppliers'
  | 'settings'
  | 'dashboard'
  | 'customers'
  | 'prescriptions'
  | 'inventory'
  | 'notifications'
  | 'marketplace'
  | 'admin_wholesalers'
  | 'wholesaler_dashboard'
  | 'wholesaler_profile'
  | 'wholesaler_catalog'
  | 'wholesaler_pricing'
  | 'wholesaler_inventory'
  | 'wholesaler_customers'
  | 'wholesaler_orders'
  | 'wholesaler_suppliers'
  | 'wholesaler_purchases'
  | 'wholesaler_deliveries'
  | 'wholesaler_finance'
  | 'wholesaler_returns'
  | 'wholesaler_reports'
  | 'wholesaler_staff';

export type Action = 'create' | 'read' | 'update' | 'delete' | 'export';

const PERMISSIONS: Record<Role, Partial<Record<Resource, Action[]>>> = {
  // Admin - Full control
  admin: {
    users: ['create', 'read', 'update', 'delete'],
    medicines: ['create', 'read', 'update', 'delete'],
    sales: ['create', 'read', 'update', 'delete', 'export'],
    reports: ['read', 'export'],
    suppliers: ['create', 'read', 'update', 'delete'],
    settings: ['read', 'update'],
    dashboard: ['read'],
    customers: ['create', 'read', 'update', 'delete'],
    prescriptions: ['create', 'read', 'update', 'delete'],
    inventory: ['create', 'read', 'update', 'delete'],
    notifications: ['read', 'update', 'delete'],
    marketplace: ['create', 'read', 'update'],
    admin_wholesalers: ['create', 'read', 'update', 'delete']
  },
  
  // Pharmacist - Daily operations
  pharmacist: {
    users: [],
    medicines: ['read'],
    sales: ['create', 'read'],
    reports: ['read'],
    suppliers: [],
    settings: [],
    dashboard: ['read'],
    customers: ['read'],
    prescriptions: ['create', 'read', 'update'],
    inventory: ['read'],
    notifications: ['read', 'update'],
    marketplace: ['create', 'read']
  },
  
  // Inventory Manager - Stock management
  inventory_manager: {
    users: [],
    medicines: ['create', 'read', 'update'],
    sales: [],
    reports: ['read', 'export'],
    suppliers: ['create', 'read', 'update'],
    settings: [],
    dashboard: ['read'],
    customers: [],
    prescriptions: [],
    inventory: ['create', 'read', 'update', 'delete'],
    notifications: ['read', 'update'],
    marketplace: ['create', 'read']
  },
  
  // Cashier - Sales and checkout
  cashier: {
    users: [],
    medicines: ['read'],
    sales: ['create', 'read'],
    reports: [],
    suppliers: [],
    settings: [],
    dashboard: ['read'],
    customers: ['read'],
    prescriptions: [],
    inventory: ['read'],
    notifications: ['read', 'update']
  },

  // Accountant - Financial reporting & audit
  accountant: {
    users: [],
    medicines: ['read'],
    sales: ['read', 'export'],
    reports: ['read', 'export'],
    suppliers: ['read'],
    settings: ['read'],
    dashboard: ['read'],
    customers: ['read'],
    prescriptions: [],
    inventory: ['read'],
    notifications: ['read', 'update'],
    wholesaler_dashboard: ['read'],
    wholesaler_finance: ['create', 'read', 'update'],
    wholesaler_reports: ['read', 'export'],
    wholesaler_orders: ['read'],
    wholesaler_customers: ['read'],
    wholesaler_purchases: ['read']
  },

  wholesaler_owner: {
    wholesaler_dashboard: ['read'],
    wholesaler_profile: ['read', 'update'],
    wholesaler_catalog: ['create', 'read', 'update', 'delete'],
    wholesaler_pricing: ['create', 'read', 'update', 'delete'],
    wholesaler_inventory: ['create', 'read', 'update', 'delete'],
    wholesaler_customers: ['create', 'read', 'update', 'delete'],
    wholesaler_orders: ['create', 'read', 'update'],
    wholesaler_suppliers: ['create', 'read', 'update', 'delete'],
    wholesaler_purchases: ['create', 'read', 'update'],
    wholesaler_deliveries: ['create', 'read', 'update'],
    wholesaler_finance: ['create', 'read', 'update'],
    wholesaler_returns: ['create', 'read', 'update'],
    wholesaler_reports: ['read', 'export'],
    wholesaler_staff: ['create', 'read', 'update', 'delete'],
    notifications: ['read', 'update']
  },

  warehouse_manager: {
    wholesaler_dashboard: ['read'],
    wholesaler_catalog: ['read'],
    wholesaler_inventory: ['create', 'read', 'update', 'delete'],
    wholesaler_suppliers: ['create', 'read', 'update'],
    wholesaler_purchases: ['create', 'read', 'update'],
    wholesaler_deliveries: ['create', 'read', 'update'],
    wholesaler_returns: ['read', 'update'],
    wholesaler_reports: ['read'],
    notifications: ['read', 'update']
  },

  inventory_officer: {
    wholesaler_dashboard: ['read'],
    wholesaler_catalog: ['read'],
    wholesaler_inventory: ['create', 'read', 'update'],
    wholesaler_purchases: ['read', 'update'],
    wholesaler_returns: ['read', 'update'],
    wholesaler_reports: ['read'],
    notifications: ['read', 'update']
  },

  sales_officer: {
    wholesaler_dashboard: ['read'],
    wholesaler_catalog: ['create', 'read', 'update', 'delete'],
    wholesaler_pricing: ['create', 'read', 'update', 'delete'],
    wholesaler_customers: ['create', 'read', 'update'],
    wholesaler_orders: ['create', 'read', 'update'],
    wholesaler_reports: ['read'],
    notifications: ['read', 'update']
  },

  order_manager: {
    wholesaler_dashboard: ['read'],
    wholesaler_catalog: ['read'],
    wholesaler_customers: ['read'],
    wholesaler_orders: ['create', 'read', 'update'],
    wholesaler_deliveries: ['create', 'read', 'update'],
    wholesaler_returns: ['read', 'update'],
    wholesaler_reports: ['read'],
    notifications: ['read', 'update']
  },

  delivery_manager: {
    wholesaler_dashboard: ['read'],
    wholesaler_orders: ['read'],
    wholesaler_deliveries: ['create', 'read', 'update'],
    wholesaler_reports: ['read'],
    notifications: ['read', 'update']
  }
};

export const hasPermission = (role: Role | string, resource: Resource, action: Action): boolean => {
  const rolePermissions = PERMISSIONS[role as Role];
  if (!rolePermissions) return false;
  
  const resourcePermissions = rolePermissions[resource];
  if (!resourcePermissions) return false;
  
  return resourcePermissions.includes(action);
};

export const canCreate = (role: Role | string, resource: Resource) => hasPermission(role, resource, 'create');
export const canRead = (role: Role | string, resource: Resource) => hasPermission(role, resource, 'read');
export const canUpdate = (role: Role | string, resource: Resource) => hasPermission(role, resource, 'update');
export const canDelete = (role: Role | string, resource: Resource) => hasPermission(role, resource, 'delete');
export const canExport = (role: Role | string, resource: Resource) => hasPermission(role, resource, 'export');

export const getUserRole = (): Role | null => {
  if (typeof window === 'undefined') return null;
  
  const user = localStorage.getItem('user');
  if (!user) return null;
  
  try {
    const userData = JSON.parse(user);
    return userData.role as Role;
  } catch {
    return null;
  }
};

export const checkAccess = (resource: Resource, action: Action): boolean => {
  const role = getUserRole();
  if (!role) return false;
  
  return hasPermission(role, resource, action);
};

export const getUserAccountType = (): 'PHARMACY' | 'WHOLESALER' | 'PLATFORM_ADMIN' => {
  if (typeof window === 'undefined') return 'PHARMACY';
  try {
    const user = localStorage.getItem('user');
    if (!user) return 'PHARMACY';
    const userData = JSON.parse(user);
    return userData.accountType || 'PHARMACY';
  } catch {
    return 'PHARMACY';
  }
};

export const getWholesalerStatus = (): string | null => {
  if (typeof window === 'undefined') return null;
  try {
    const user = localStorage.getItem('user');
    if (!user) return null;
    return JSON.parse(user).wholesalerStatus || null;
  } catch {
    return null;
  }
};

// Role display names
export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Administrator',
  pharmacist: 'Pharmacist',
  inventory_manager: 'Inventory Manager',
  cashier: 'Cashier',
  accountant: 'Accountant',
  wholesaler_owner: 'Wholesaler Owner',
  warehouse_manager: 'Warehouse Manager',
  inventory_officer: 'Inventory Officer',
  sales_officer: 'Sales Officer',
  order_manager: 'Order Manager',
  delivery_manager: 'Delivery Manager'
};

// Role descriptions
export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  admin: 'Full system control - manage users, medicines, sales, and settings',
  pharmacist: 'Daily operations - view medicines, process sales, generate invoices',
  inventory_manager: 'Stock management - add/update medicines, track inventory, monitor expiry',
  cashier: 'Sales operations - process sales, view inventory, handle checkout',
  accountant: 'Financial reporting, profit & loss, tax, and audit log review',
  wholesaler_owner: 'Full control over wholesaler business, staff, catalog, orders, and finance',
  warehouse_manager: 'Manage warehouses, batch inventory, purchasing, and deliveries',
  inventory_officer: 'Receive stock, manage batches, adjustments, and stock transfers',
  sales_officer: 'Manage pharmacy customers, pricing rules, and wholesale orders',
  order_manager: 'Process wholesale orders, coordinate fulfillment, and review returns',
  delivery_manager: 'Assign drivers/vehicles, dispatch shipments, and confirm deliveries'
};

// Custom hook for permissions
export const usePermissions = () => {
  const role = getUserRole();
  
  return {
    role,
    canCreate: (resource: Resource) => role ? canCreate(role, resource) : false,
    canRead: (resource: Resource) => role ? canRead(role, resource) : false,
    canUpdate: (resource: Resource) => role ? canUpdate(role, resource) : false,
    canDelete: (resource: Resource) => role ? canDelete(role, resource) : false,
    canExport: (resource: Resource) => role ? canExport(role, resource) : false,
    hasPermission: (resource: Resource, action: Action) => role ? hasPermission(role, resource, action) : false,
  };
};
// Commit on 2024-06-8 at 9:26
// Commit on 2024-06-16 at 10:16
