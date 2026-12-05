const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:5001/api';

const User = require('../src/models/User');
const Medicine = require('../src/models/Medicine');
const Order = require('../src/models/Order');
const Customer = require('../src/models/Customer');
const StockMovement = require('../src/models/StockMovement');
const Notification = require('../src/models/Notification');

let adminToken;
let cashierToken;
let invManagerToken;
let initialCounts = {};
let initialMedicines = [];

async function apiFetch(path, token, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });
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
  await mongoose.connect(process.env.MONGODB_URI);

  const [admin, cashier, invMgr] = await Promise.all([
    User.findOne({ role: 'admin', status: 'active' }).lean(),
    User.findOne({ role: 'cashier', status: 'active' }).lean(),
    User.findOne({ role: 'inventory_manager', status: 'active' }).lean(),
  ]);

  assert.ok(admin, 'Active admin user must exist');
  adminToken = jwt.sign({ id: admin._id, role: admin.role, email: admin.email }, process.env.JWT_SECRET, { expiresIn: '1h' });
  if (cashier) {
    cashierToken = jwt.sign({ id: cashier._id, role: cashier.role, email: cashier.email }, process.env.JWT_SECRET, { expiresIn: '1h' });
  }
  if (invMgr) {
    invManagerToken = jwt.sign({ id: invMgr._id, role: invMgr.role, email: invMgr.email }, process.env.JWT_SECRET, { expiresIn: '1h' });
  }

  for (const col of ['medicines', 'orders', 'customers', 'suppliers', 'users']) {
    initialCounts[col] = await mongoose.connection.db.collection(col).countDocuments();
  }
  initialMedicines = await Medicine.find({}).select('_id stockQty').lean();
});

test.after(async () => {
  // Verify existing records and stock quantities remain completely intact
  for (const col of ['medicines', 'orders', 'customers', 'suppliers', 'users']) {
    const afterCount = await mongoose.connection.db.collection(col).countDocuments();
    assert.equal(afterCount, initialCounts[col], `Collection ${col} count must be unchanged`);
  }
  for (const m of initialMedicines) {
    const current = await Medicine.findById(m._id).select('stockQty').lean();
    assert.equal(current?.stockQty, m.stockQty, `Medicine ${m._id} stockQty must be unchanged`);
  }
  await mongoose.disconnect();
});

test('1. Customers API is mounted and supports CRUD + RBAC on loyalty', async () => {
  const listRes = await apiFetch('/customers', adminToken);
  assert.equal(listRes.status, 200);

  const uniquePhone = `+251999${Date.now().toString().slice(-6)}`;
  const createRes = await apiFetch('/customers', adminToken, {
    method: 'POST',
    body: JSON.stringify({ name: '__TEST_CUSTOMER__', phone: uniquePhone }),
  });
  assert.equal(createRes.status, 201);
  const custId = createRes.body._id;

  try {
    if (cashierToken) {
      const forbiddenLoyalty = await apiFetch(`/customers/${custId}/loyalty`, cashierToken, {
        method: 'PATCH',
        body: JSON.stringify({ points: 10, operation: 'add' }),
      });
      assert.equal(forbiddenLoyalty.status, 403);
    }

    const okLoyalty = await apiFetch(`/customers/${custId}/loyalty`, adminToken, {
      method: 'PATCH',
      body: JSON.stringify({ points: 10, operation: 'add' }),
    });
    assert.equal(okLoyalty.status, 200);
    assert.equal(okLoyalty.body.loyaltyPoints, 10);
  } finally {
    await Customer.findByIdAndDelete(custId);
  }
});

test('2. Dashboard /sales-trend returns real 30-day database series (not hardcoded mock)', async () => {
  const res = await apiFetch('/dashboard/sales-trend', adminToken);
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body), 'sales-trend must return an array');
  assert.equal(res.body.length, 30, 'sales-trend must cover 30 days');
  assert.equal(res.body.some((d) => d.date === '2026-03-27'), false, 'must not contain hardcoded 2026-03-27 mock');
});

test('3. RBAC blocks unauthorized roles on expenses and audit-logs', async () => {
  if (invManagerToken) {
    const expRes = await apiFetch('/expenses', invManagerToken, {
      method: 'POST',
      body: JSON.stringify({ title: 'Unauthorized', amount: 10 }),
    });
    assert.equal(expRes.status, 403);

    const auditRes = await apiFetch('/reports/audit-logs', invManagerToken);
    assert.equal(auditRes.status, 403);
  }
  if (cashierToken) {
    const expRes = await apiFetch('/expenses', cashierToken, {
      method: 'POST',
      body: JSON.stringify({ title: 'Unauthorized', amount: 10 }),
    });
    assert.equal(expRes.status, 403);
  }
});

test('4. Expired medicines are blocked from sale, and valid sales snapshot costPrice & reconcile stock', async () => {
  const expiredMed = await Medicine.create({
    name: '__TEST_EXPIRED_MED__',
    genericName: 'Test',
    category: 'Analgesics',
    stockQty: 10,
    unitPrice: 50,
    costPrice: 30,
    expiryDate: new Date('2020-01-01'),
  });

  const validMed = await Medicine.create({
    name: '__TEST_VALID_MED__',
    genericName: 'Test',
    category: 'Analgesics',
    stockQty: 20,
    reorderLevel: 5,
    unitPrice: 100,
    costPrice: 45,
    expiryDate: new Date('2029-01-01'),
  });

  let createdOrderId = null;
  const testStart = new Date();

  try {
    // 4a. Expired medicine must be rejected
    const expiredOrder = await apiFetch('/orders', adminToken, {
      method: 'POST',
      body: JSON.stringify({
        customerName: 'Test Walk-in',
        items: [{ medicineId: String(expiredMed._id), quantity: 1 }],
      }),
    });
    assert.equal(expiredOrder.status, 400);
    assert.match(expiredOrder.body.message, /expired/i);

    // 4b. Valid order snapshots costPrice
    const createOrder = await apiFetch('/orders', adminToken, {
      method: 'POST',
      body: JSON.stringify({
        customerName: 'Test Walk-in',
        items: [{ medicineId: String(validMed._id), quantity: 3 }],
      }),
    });
    assert.equal(createOrder.status, 201);
    createdOrderId = createOrder.body.order._id;
    assert.equal(createOrder.body.order.items[0].costPrice, 45);

    // 4c. Complete order deducts stock transactionally
    const completeRes = await apiFetch(`/orders/${createdOrderId}/complete`, adminToken, {
      method: 'POST',
      body: JSON.stringify({ paymentMethod: 'cash', amountReceived: 500, change: 200 }),
    });
    assert.equal(completeRes.status, 200);
    const afterComplete = await Medicine.findById(validMed._id).lean();
    assert.equal(afterComplete.stockQty, 17);

    // 4d. Return order restores stock transactionally
    const returnRes = await apiFetch(`/orders/${createdOrderId}/return`, adminToken, {
      method: 'POST',
      body: JSON.stringify({ reason: 'Automated test return' }),
    });
    assert.equal(returnRes.status, 200);
    const afterReturn = await Medicine.findById(validMed._id).lean();
    assert.equal(afterReturn.stockQty, 20);
  } finally {
    if (createdOrderId) {
      await StockMovement.deleteMany({ referenceId: createdOrderId });
      await Order.findByIdAndDelete(createdOrderId);
    }
    await Notification.deleteMany({ createdAt: { $gte: testStart }, message: /__TEST_/ });
    await Medicine.findByIdAndDelete(expiredMed._id);
    await Medicine.findByIdAndDelete(validMed._id);
  }
});

