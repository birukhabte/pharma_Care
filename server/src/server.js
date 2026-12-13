require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/database');
const notificationScheduler = require('./services/notificationScheduler');
const { localeMiddleware } = require('./utils/i18n');

// Import routes
const authRoutes = require('./routes/auth');
const medicineRoutes = require('./routes/medicines');
const dashboardRoutes = require('./routes/dashboard');
const supplierRoutes = require('./routes/suppliers');
const prescriptionRoutes = require('./routes/prescriptions');
const purchaseOrderRoutes = require('./routes/purchaseOrders');
const stockMovementRoutes = require('./routes/stockMovements');
const notificationRoutes = require('./routes/notifications');
const settingsRoutes = require('./routes/settings');
const auditLogRoutes = require('./routes/auditLogs');

const productRoutes = require('./routes/products');
const categoryRoutes = require('./routes/categories');
const orderRoutes = require('./routes/orders');
const userRoutes = require('./routes/users');
const customerRoutes = require('./routes/customers');
const publicContentRoutes = require('./routes/publicContent');
const reportRoutes = require('./routes/reports');
const expenseRoutes = require('./routes/expenses');
const batchRoutes = require('./routes/batches');
const shiftRoutes = require('./routes/shifts');
const backupRoutes = require('./routes/backup');
const wholesalerRoutes = require('./routes/wholesalers');
const adminWholesalerRoutes = require('./routes/adminWholesalers');
const wholesalerCatalogRoutes = require('./routes/wholesalerCatalog');
const wholesalerInventoryRoutes = require('./routes/wholesalerInventory');
const wholesalerCustomerRoutes = require('./routes/wholesalerCustomers');
const wholesalerOrderRoutes = require('./routes/wholesalerOrders');
const marketplaceRoutes = require('./routes/marketplace');
const wholesalerOperationsRoutes = require('./routes/wholesalerOperations');
const wholesalerReportRoutes = require('./routes/wholesalerReports');

const app = express();
const PORT = process.env.PORT || 5000;

connectDB();

// Configure CORS to allow frontend
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    const allowedOrigins = [
      'http://localhost:3000',
      'http://localhost:5173',
      'http://localhost:5001',
    ];
    
    // Check if origin is in allowed list or matches Vercel pattern
    if (allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) {
      callback(null, true);
    } else {
      console.log('❌ CORS blocked origin:', origin);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));
app.use(express.json({ limit: '5mb' }));
app.use(localeMiddleware);

// Register routes
app.use('/api/auth', authRoutes);
app.use('/api/public-content', publicContentRoutes);
app.use('/api/medicines', medicineRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/prescriptions', prescriptionRoutes);
app.use('/api/purchase-orders', purchaseOrderRoutes);
app.use('/api/stock-movements', stockMovementRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/audit-logs', auditLogRoutes);

app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/users', userRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/batches', batchRoutes);
app.use('/api/shifts', shiftRoutes);
app.use('/api/backup', backupRoutes);
app.use('/api/wholesalers', wholesalerRoutes);
app.use('/api/admin/wholesalers', adminWholesalerRoutes);
app.use('/api/wholesaler/catalog', wholesalerCatalogRoutes);
app.use('/api/wholesaler/inventory', wholesalerInventoryRoutes);
app.use('/api/wholesaler/customers', wholesalerCustomerRoutes);
app.use('/api/wholesaler/orders', wholesalerOrderRoutes);
app.use('/api/marketplace', marketplaceRoutes);
app.use('/api/wholesaler', wholesalerOperationsRoutes);
app.use('/api/wholesaler/reports', wholesalerReportRoutes);

// Root route
app.get('/', (req, res) => {
  res.json({ 
    message: 'PharmaCare API Server',
    status: 'running',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      auth: '/api/auth',
      medicines: '/api/medicines',
      dashboard: '/api/dashboard',
      suppliers: '/api/suppliers',
      prescriptions: '/api/prescriptions',
      users: '/api/users',
      products: '/api/products',
      orders: '/api/orders'
    }
  });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server (only in non-serverless environment)
if (process.env.VERCEL !== '1') {
  app.listen(PORT, () => {
    console.log(`PharmaCare API running on port ${PORT}`);
    console.log(`Available routes:`);
    console.log(`  - /api/auth`);
    console.log(`  - /api/medicines`);
    console.log(`  - /api/dashboard`);
    console.log(`  - /api/suppliers`);
    console.log(`  - /api/prescriptions`);
    console.log(`  - /api/purchase-orders`);
    console.log(`  - /api/stock-movements`);
    console.log(`  - /api/notifications`);
    console.log(`  - /api/settings`);
    console.log(`  - /api/audit-logs`);
    console.log(`  - /api/products`);
    console.log(`  - /api/orders`);
    console.log(`  - /api/users`);
    console.log(`  - /api/seed (POST to seed database)`);
    
    // Start notification scheduler
    notificationScheduler.start();
  });
}

// Export for Vercel serverless functions
module.exports = app;
