const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const app = require('../src/server');
const User = require('../src/models/User');
const Wholesaler = require('../src/models/Wholesaler');
const Warehouse = require('../src/models/Warehouse');
const WholesaleProduct = require('../src/models/WholesaleProduct');
const WholesalePricingRule = require('../src/models/WholesalePricingRule');
const WholesaleBatch = require('../src/models/WholesaleBatch');
const WholesaleStockMovement = require('../src/models/WholesaleStockMovement');
const WholesaleCustomer = require('../src/models/WholesaleCustomer');
const WholesaleOrder = require('../src/models/WholesaleOrder');
const WholesaleSupplier = require('../src/models/WholesaleSupplier');
const WholesalePurchaseOrder = require('../src/models/WholesalePurchaseOrder');
const WholesaleDelivery = require('../src/models/WholesaleDelivery');
const WholesaleInvoice = require('../src/models/WholesaleInvoice');
const WholesalePayment = require('../src/models/WholesalePayment');
const WholesaleCreditNote = require('../src/models/WholesaleCreditNote');
const WholesaleReturn = require('../src/models/WholesaleReturn');
const Medicine = require('../src/models/Medicine');

let httpServer;
let BASE_URL;
let adminToken;
let pharmacyToken;
let wholesalerAToken;
let wholesalerBToken;
let wholesalerAId;
let wholesalerBId;
let createdMedicineId;
let warehouseA1Id;
let warehouseA2Id;
let productAId;
let batchAId;
let orderAId;
let invoiceAId;
let paymentAId;
let returnAId;

const createdIds = {
  users: [],
  wholesalers: [],
  medicines: [],
};

async function apiFetch(path, token, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  const text = await res.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  return { status: res.status, body };
}

test.before(async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGODB_URI);
  }
  await new Promise((resolve) => {
    httpServer = app.listen(0, () => {
      const addr = httpServer.address();
      BASE_URL = `http://127.0.0.1:${addr.port}/api`;
      resolve();
    });
  });

  const admin = await User.findOne({ role: 'admin', status: 'active' }).lean();
  const pharmacist = await User.findOne({ role: 'pharmacist', status: 'active' }).lean();
  assert.ok(admin, 'Active admin user must exist');

  adminToken = jwt.sign(
    { id: admin._id, role: admin.role, email: admin.email, accountType: 'PHARMACY' },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
  const pUser = pharmacist || admin;
  pharmacyToken = jwt.sign(
    { id: pUser._id, role: pUser.role, email: pUser.email, accountType: 'PHARMACY' },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
});

test.after(async () => {
  // Clean up all test records
  const wIds = createdIds.wholesalers;
  if (wIds.length > 0) {
    await Promise.all([
      WholesaleReturn.deleteMany({ wholesalerId: { $in: wIds } }),
      WholesaleCreditNote.deleteMany({ wholesalerId: { $in: wIds } }),
      WholesalePayment.deleteMany({ wholesalerId: { $in: wIds } }),
      WholesaleInvoice.deleteMany({ wholesalerId: { $in: wIds } }),
      WholesaleDelivery.deleteMany({ wholesalerId: { $in: wIds } }),
      WholesalePurchaseOrder.deleteMany({ wholesalerId: { $in: wIds } }),
      WholesaleSupplier.deleteMany({ wholesalerId: { $in: wIds } }),
      WholesaleOrder.deleteMany({ wholesalerId: { $in: wIds } }),
      WholesaleCustomer.deleteMany({ wholesalerId: { $in: wIds } }),
      WholesaleStockMovement.deleteMany({ wholesalerId: { $in: wIds } }),
      WholesaleBatch.deleteMany({ wholesalerId: { $in: wIds } }),
      WholesalePricingRule.deleteMany({ wholesalerId: { $in: wIds } }),
      WholesaleProduct.deleteMany({ wholesalerId: { $in: wIds } }),
      Warehouse.deleteMany({ wholesalerId: { $in: wIds } }),
      Wholesaler.deleteMany({ _id: { $in: wIds } }),
    ]);
  }
  if (createdIds.users.length > 0) {
    await User.deleteMany({ _id: { $in: createdIds.users } });
  }
  if (createdIds.medicines.length > 0) {
    await Medicine.deleteMany({ _id: { $in: createdIds.medicines } });
  }
  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
  }
  await mongoose.disconnect();
});

test('1. Wholesaler registration creates PENDING account and blocks operational endpoints until APPROVED', async () => {
  const ts = Date.now();
  const regA = await apiFetch('/wholesalers/register', null, {
    method: 'POST',
    body: JSON.stringify({
      businessName: `Test Pharma Wholesale A ${ts}`,
      registrationNumber: `REG-A-${ts}`,
      wholesaleLicenseNumber: `LIC-A-${ts}`,
      tinNumber: `TIN-A-${ts}`,
      businessEmail: `whA-${ts}@example.com`,
      businessPhone: '+251911000001',
      address: 'Bole Subcity',
      region: 'Addis Ababa',
      city: 'Addis Ababa',
      contactPerson: 'Abebe Kebede',
      ownerFullName: 'Abebe Owner',
      ownerEmail: `ownerA-${ts}@example.com`,
      password: 'Password123!',
    }),
  });
  assert.equal(regA.status, 201);
  assert.equal(regA.body.wholesaler.status, 'PENDING');
  wholesalerAToken = regA.body.token;
  wholesalerAId = regA.body.wholesaler._id;
  createdIds.wholesalers.push(wholesalerAId);
  createdIds.users.push(regA.body.user.id);

  // Unapproved wholesaler cannot access catalog
  const blockedRes = await apiFetch('/wholesaler/catalog/products', wholesalerAToken);
  assert.equal(blockedRes.status, 403);

  // Register Wholesaler B for tenant isolation tests
  const regB = await apiFetch('/wholesalers/register', null, {
    method: 'POST',
    body: JSON.stringify({
      businessName: `Test Pharma Wholesale B ${ts}`,
      registrationNumber: `REG-B-${ts}`,
      wholesaleLicenseNumber: `LIC-B-${ts}`,
      tinNumber: `TIN-B-${ts}`,
      businessEmail: `whB-${ts}@example.com`,
      businessPhone: '+251911000002',
      address: 'Kirkos Subcity',
      region: 'Addis Ababa',
      city: 'Addis Ababa',
      contactPerson: 'Tigist Contact',
      ownerFullName: 'Tigist Owner',
      ownerEmail: `ownerB-${ts}@example.com`,
      password: 'Password123!',
    }),
  });
  assert.equal(regB.status, 201);
  wholesalerBToken = regB.body.token;
  wholesalerBId = regB.body.wholesaler._id;
  createdIds.wholesalers.push(wholesalerBId);
  createdIds.users.push(regB.body.user.id);
});

test('2. Platform admin can approve wholesalers and reject with reason', async () => {
  const approveA = await apiFetch(`/admin/wholesalers/${wholesalerAId}/status`, adminToken, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'APPROVED' }),
  });
  assert.equal(approveA.status, 200);
  assert.equal(approveA.body.wholesaler.status, 'APPROVED');

  // Rejection requires reason
  const badReject = await apiFetch(`/admin/wholesalers/${wholesalerBId}/status`, adminToken, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'REJECTED' }),
  });
  assert.equal(badReject.status, 400);

  const approveB = await apiFetch(`/admin/wholesalers/${wholesalerBId}/status`, adminToken, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'APPROVED' }),
  });
  assert.equal(approveB.status, 200);
});

test('3. Catalog creation reuses shared Medicine, enforces bulk pricing rules, EFDA activation & packaging', async () => {
  const ts = Date.now();
  // Create shared Medicine (simulating approved shared catalog item)
  const sharedMed = await Medicine.create({
    name: `Paracetamol Test ${ts}`,
    genericName: 'Acetaminophen',
    category: 'Analgesics',
    manufacturer: 'EPHARM',
    dosageForm: 'Tablet',
    strength: '500mg',
    schedule: 'OTC',
    efdaRegistrationNumber: `EFDA-${ts}`,
    efdaExpiryDate: new Date('2029-12-31'),
    stockQty: 0,
  });
  createdMedicineId = sharedMed._id;
  createdIds.medicines.push(createdMedicineId);

  // Wholesaler can submit a catalog request when medicine is not found
  const medReq = await apiFetch('/wholesaler/catalog/medicine-requests', wholesalerAToken, {
    method: 'POST',
    body: JSON.stringify({
      name: `NewMed ${ts}`,
      genericName: 'NewGeneric',
      strength: '250mg',
      dosageForm: 'Capsule',
    }),
  });
  assert.equal(medReq.status, 201);

  // Activation blocked if EFDA expiry is expired
  const badActivate = await apiFetch('/wholesaler/catalog/products', wholesalerAToken, {
    method: 'POST',
    body: JSON.stringify({
      medicineId: createdMedicineId,
      sku: `SKU-BAD-${ts}`,
      wholesalePrice: 15,
      moq: 10,
      efdaRegistrationNumber: 'EFDA-OLD',
      efdaExpiryDate: '2020-01-01',
      status: 'active',
    }),
  });
  assert.equal(badActivate.status, 400);

  // Create product A reusing shared Medicine with packaging & valid EFDA
  const prodRes = await apiFetch('/wholesaler/catalog/products', wholesalerAToken, {
    method: 'POST',
    body: JSON.stringify({
      medicineId: createdMedicineId,
      sku: `SKU-PARA-${ts}`,
      wholesalePrice: 15,
      moq: 10,
      efdaRegistrationNumber: `EFDA-${ts}`,
      efdaExpiryDate: '2029-12-31',
      status: 'active',
      packaging: {
        baseUnit: 'Tablet',
        levels: [{ name: 'Strip', conversionFactor: 10 }, { name: 'Box', conversionFactor: 100 }],
        sellingUnit: 'Box',
      },
    }),
  });
  assert.equal(prodRes.status, 201);
  productAId = prodRes.body.product._id;
  assert.equal(prodRes.body.product.packaging.packSummary, 'Box of 100');

  // Overlapping / gap tiers must be rejected
  const gapTiers = await apiFetch(`/wholesaler/catalog/pricing-rules/bulk-tiers/${productAId}`, wholesalerAToken, {
    method: 'PUT',
    body: JSON.stringify({
      tiers: [
        { minQty: 1, maxQty: 40, unitPrice: 15 },
        { minQty: 50, maxQty: 99, unitPrice: 14 },
      ],
    }),
  });
  assert.equal(gapTiers.status, 400);

  // Continuous tiers (1-49 -> 15, 50-99 -> 14, 100+ -> 13) accepted
  const validTiers = await apiFetch(`/wholesaler/catalog/pricing-rules/bulk-tiers/${productAId}`, wholesalerAToken, {
    method: 'PUT',
    body: JSON.stringify({
      tiers: [
        { minQty: 1, maxQty: 49, unitPrice: 15 },
        { minQty: 50, maxQty: 99, unitPrice: 14 },
        { minQty: 100, maxQty: null, unitPrice: 13 },
      ],
    }),
  });
  assert.equal(validTiers.status, 200);

  const preview60 = await apiFetch('/wholesaler/catalog/pricing-rules/preview', wholesalerAToken, {
    method: 'POST',
    body: JSON.stringify({ wholesaleProductId: productAId, quantity: 60 }),
  });
  assert.equal(preview60.status, 200);
  assert.equal(preview60.body.unitPrice, 14);
  assert.equal(preview60.body.ruleSource, 'bulk_tier');

  // Create two warehouses & receive batch
  const wh1 = await apiFetch('/wholesaler/inventory/warehouses', wholesalerAToken, {
    method: 'POST',
    body: JSON.stringify({ name: 'Main WH', code: `WH1-${ts}`, city: 'Addis Ababa' }),
  });
  assert.equal(wh1.status, 201);
  warehouseA1Id = wh1.body.warehouse._id;

  const wh2 = await apiFetch('/wholesaler/inventory/warehouses', wholesalerAToken, {
    method: 'POST',
    body: JSON.stringify({ name: 'Branch WH', code: `WH2-${ts}`, city: 'Adama' }),
  });
  assert.equal(wh2.status, 201);
  warehouseA2Id = wh2.body.warehouse._id;

  // Reject expired batch
  const expiredRx = await apiFetch('/wholesaler/inventory/batches/receive', wholesalerAToken, {
    method: 'POST',
    body: JSON.stringify({
      wholesaleProductId: productAId,
      warehouseId: warehouseA1Id,
      batchNumber: `EXP-${ts}`,
      expiryDate: '2020-01-01',
      quantity: 50,
      purchasePrice: 9,
    }),
  });
  assert.equal(expiredRx.status, 400);

  // Receive valid batch
  const validRx = await apiFetch('/wholesaler/inventory/batches/receive', wholesalerAToken, {
    method: 'POST',
    body: JSON.stringify({
      wholesaleProductId: productAId,
      warehouseId: warehouseA1Id,
      batchNumber: `B-${ts}`,
      expiryDate: '2029-12-31',
      quantity: 200,
      purchasePrice: 9,
    }),
  });
  assert.equal(validRx.status, 201);
  batchAId = validRx.body.batch._id;

  // Transfer 20 units to Warehouse 2
  const txRes = await apiFetch('/wholesaler/inventory/batches/transfer', wholesalerAToken, {
    method: 'POST',
    body: JSON.stringify({ sourceBatchId: batchAId, targetWarehouseId: warehouseA2Id, quantity: 20 }),
  });
  assert.equal(txRes.status, 200);
});

test('4. Tenant isolation prevents Wholesaler B from accessing Wholesaler A resources', async () => {
  const bProducts = await apiFetch('/wholesaler/catalog/products', wholesalerBToken);
  assert.equal(bProducts.status, 200);
  assert.equal(bProducts.body.products.length, 0);

  const bUpdateA = await apiFetch(`/wholesaler/catalog/products/${productAId}`, wholesalerBToken, {
    method: 'PUT',
    body: JSON.stringify({ wholesalePrice: 1 }),
  });
  assert.equal(bUpdateA.status, 404);
});

test('5. Pharmacy marketplace comparison, bulk order creation, transactional reservation, delivery, finance & returns', async () => {
  // Compare medicine offers
  const cmpRes = await apiFetch(`/marketplace/medicines/${createdMedicineId}/compare`, pharmacyToken);
  assert.equal(cmpRes.status, 200);
  assert.equal(cmpRes.body.offers.length, 1);
  assert.equal(cmpRes.body.offers[0].unitPrice, 15);

  // Place bulk order for 60 units (bulk tier -> 14 ETB/unit)
  const ordRes = await apiFetch('/marketplace/orders', pharmacyToken, {
    method: 'POST',
    body: JSON.stringify({
      wholesalerId: wholesalerAId,
      items: [{ wholesaleProductId: productAId, quantity: 60 }],
      deliveryAddress: 'Piassa Pharmacy, Addis Ababa',
    }),
  });
  assert.equal(ordRes.status, 201);
  orderAId = ordRes.body.order._id;
  assert.equal(ordRes.body.order.items[0].unitPrice, 14);
  assert.equal(ordRes.body.order.status, 'PENDING');

  // Verify stock reserved (200 - 60 = 140 available)
  const prodCheck = await WholesaleProduct.findById(productAId).lean();
  assert.equal(prodCheck.availableQty, 140);
  assert.equal(prodCheck.reservedQty, 60);

  // Wholesaler confirms -> processes -> packs -> dispatches -> delivers
  for (const st of ['CONFIRMED', 'PROCESSING', 'PACKED', 'DISPATCHED', 'DELIVERED']) {
    const stRes = await apiFetch(`/wholesaler/orders/${orderAId}/status`, wholesalerAToken, {
      method: 'PATCH',
      body: JSON.stringify({ status: st }),
    });
    assert.equal(stRes.status, 200);
    assert.equal(stRes.body.order.status, st);
  }

  // Generate invoice & pharmacy submits Telebirr payment -> wholesaler verifies
  const invRes = await apiFetch('/wholesaler/finance/invoices', wholesalerAToken, {
    method: 'POST',
    body: JSON.stringify({ wholesaleOrderId: orderAId }),
  });
  assert.equal(invRes.status, 201);
  invoiceAId = invRes.body.invoice._id;

  const paySubmit = await apiFetch('/marketplace/payments', pharmacyToken, {
    method: 'POST',
    body: JSON.stringify({
      invoiceId: invoiceAId,
      amount: invRes.body.invoice.totalAmount,
      paymentMethod: 'mobile',
      gatewayReference: `TB-${Date.now()}`,
    }),
  });
  assert.equal(paySubmit.status, 201);
  assert.equal(paySubmit.body.payment.status, 'PENDING_VERIFICATION');
  paymentAId = paySubmit.body.payment._id;

  const payVerify = await apiFetch(`/wholesaler/finance/payments/${paymentAId}/verify`, wholesalerAToken, {
    method: 'PATCH',
    body: JSON.stringify({ approved: true }),
  });
  assert.equal(payVerify.status, 200);
  assert.equal(payVerify.body.payment.status, 'VERIFIED');

  // Pharmacy requests return -> wholesaler approves -> inspects (quarantine, does not restock!)
  const retReq = await apiFetch(`/marketplace/orders/${orderAId}/returns`, pharmacyToken, {
    method: 'POST',
    body: JSON.stringify({ items: [{ wholesaleProductId: productAId, quantity: 5, reason: 'damaged' }] }),
  });
  assert.equal(retReq.status, 201);
  returnAId = retReq.body.returnRequest._id;

  const retRev = await apiFetch(`/wholesaler/returns/${returnAId}/review`, wholesalerAToken, {
    method: 'PATCH',
    body: JSON.stringify({ approve: true }),
  });
  assert.equal(retRev.status, 200);

  const retInsp = await apiFetch(`/wholesaler/returns/${returnAId}/inspect`, wholesalerAToken, {
    method: 'POST',
    body: JSON.stringify({
      warehouseId: warehouseA1Id,
      resolution: 'credit_note',
      items: [{ wholesaleProductId: productAId, inspectedQty: 5, disposition: 'quarantine' }],
    }),
  });
  assert.equal(retInsp.status, 200);
  assert.equal(retInsp.body.returnRequest.status, 'COMPLETED');

  // Available qty remains 140 (quarantined return was NOT added back to sellable stock)
  const prodAfterReturn = await WholesaleProduct.findById(productAId).lean();
  assert.equal(prodAfterReturn.availableQty, 140);
});

test('6. Dashboard, 14 reports, and Admin monitoring return live data', async () => {
  const dash = await apiFetch('/wholesalers/dashboard', wholesalerAToken);
  assert.equal(dash.status, 200);
  assert.ok(dash.body.metrics.totalProducts >= 1);

  const reportTypes = [
    'daily-sales',
    'monthly-sales',
    'product-sales',
    'customer-purchases',
    'inventory',
    'stock-movements',
    'expiry',
    'low-stock',
    'purchases',
    'suppliers',
    'outstanding-payments',
    'profit-loss',
    'returns',
    'delivery-performance',
  ];
  for (const rt of reportTypes) {
    const r = await apiFetch(`/wholesaler/reports/${rt}`, wholesalerAToken);
    assert.equal(r.status, 200, `Report ${rt} should return 200`);
    assert.ok(Array.isArray(r.body.rows), `Report ${rt} should return rows array`);
  }

  const mon = await apiFetch('/admin/wholesalers/monitoring', adminToken);
  assert.equal(mon.status, 200);
  assert.ok(mon.body.summary.totalWholesalers >= 2);
});

