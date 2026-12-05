const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:5001/api';

const User = require('../src/models/User');
const Medicine = require('../src/models/Medicine');
const Batch = require('../src/models/Batch');
const Order = require('../src/models/Order');
const Prescription = require('../src/models/Prescription');
const CashShift = require('../src/models/CashShift');
const StockMovement = require('../src/models/StockMovement');
const AuditLog = require('../src/models/AuditLog');
const Notification = require('../src/models/Notification');

let adminToken;
let adminUser;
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
  adminUser = await User.findOne({ role: 'admin', status: 'active' }).lean();
  assert.ok(adminUser, 'Active admin user must exist');
  adminToken = jwt.sign({ id: adminUser._id, role: adminUser.role, email: adminUser.email }, process.env.JWT_SECRET, { expiresIn: '1h' });

  for (const col of ['medicines', 'orders', 'customers', 'suppliers', 'users']) {
    initialCounts[col] = await mongoose.connection.db.collection(col).countDocuments();
  }
  initialMedicines = await Medicine.find({}).select('_id stockQty').lean();
});

test.after(async () => {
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

test('1. Prescriptions create, partial fill, full dispense & stock deduction', async () => {
  const med = await Medicine.create({
    name: '__TEST_RX_MED__',
    genericName: 'Test',
    category: 'Antibiotics',
    stockQty: 15,
    reorderLevel: 5,
    unitPrice: 40,
    costPrice: 20,
    expiryDate: new Date('2029-06-01'),
  });

  let rxId = null;
  try {
    const createRes = await apiFetch('/prescriptions', adminToken, {
      method: 'POST',
      body: JSON.stringify({
        patientName: '__TEST_PATIENT__',
        doctorName: 'Dr. Test',
        medicines: [{ medicineId: String(med._id), medicineName: med.name, dosage: '1 tab', frequency: 'BID', duration: '5d', quantity: 5 }],
      }),
    });
    assert.equal(createRes.status, 201);
    rxId = createRes.body._id;

    const partialRes = await apiFetch(`/prescriptions/${rxId}/fill`, adminToken, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'partially_filled' }),
    });
    assert.equal(partialRes.status, 200);
    assert.equal(partialRes.body.status, 'partially_filled');

    const fillRes = await apiFetch(`/prescriptions/${rxId}/fill`, adminToken, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'filled' }),
    });
    assert.equal(fillRes.status, 200);
    assert.equal(fillRes.body.status, 'filled');

    const updatedMed = await Medicine.findById(med._id).lean();
    assert.equal(updatedMed.stockQty, 10);
  } finally {
    if (rxId) {
      await StockMovement.deleteMany({ referenceId: rxId });
      await Prescription.findByIdAndDelete(rxId);
    }
    await Medicine.findByIdAndDelete(med._id);
  }
});

test('2. Multi-batch FEFO deduction & Batch Recall', async () => {
  const med = await Medicine.create({
    name: '__TEST_FEFO_MED__',
    genericName: 'Test',
    category: 'Analgesics',
    stockQty: 0,
    reorderLevel: 5,
    unitPrice: 60,
    costPrice: 30,
  });

  let batchEarlyId = null;
  let batchLateId = null;
  let orderId = null;
  const testStart = new Date();

  try {
    const b1 = await apiFetch('/batches', adminToken, {
      method: 'POST',
      body: JSON.stringify({
        medicine: String(med._id),
        batchNumber: `__FEFO_EARLY_${Date.now()}`,
        expiryDate: '2027-06-01',
        quantity: 5,
      }),
    });
    assert.equal(b1.status, 201);
    batchEarlyId = b1.body._id;

    const b2 = await apiFetch('/batches', adminToken, {
      method: 'POST',
      body: JSON.stringify({
        medicine: String(med._id),
        batchNumber: `__FEFO_LATE_${Date.now()}`,
        expiryDate: '2028-12-01',
        quantity: 10,
      }),
    });
    assert.equal(b2.status, 201);
    batchLateId = b2.body._id;

    const orderRes = await apiFetch('/orders', adminToken, {
      method: 'POST',
      body: JSON.stringify({
        customerName: 'FEFO Test',
        items: [{ medicineId: String(med._id), quantity: 7 }],
      }),
    });
    assert.equal(orderRes.status, 201);
    orderId = orderRes.body.order._id;

    const compRes = await apiFetch(`/orders/${orderId}/complete`, adminToken, {
      method: 'POST',
      body: JSON.stringify({ paymentMethod: 'cash', amountReceived: 1000, change: 0 }),
    });
    assert.equal(compRes.status, 200);

    const earlyAfter = await Batch.findById(batchEarlyId).lean();
    const lateAfter = await Batch.findById(batchLateId).lean();
    assert.equal(earlyAfter.remainingQty, 0, 'Earliest expiry batch must be depleted first (FEFO)');
    assert.equal(lateAfter.remainingQty, 8, 'Remaining 2 units deducted from later batch');

    const recallRes = await apiFetch(`/batches/${batchLateId}/recall`, adminToken, { method: 'PATCH' });
    assert.equal(recallRes.status, 200);
    assert.equal(recallRes.body.status, 'recalled');
    assert.equal(recallRes.body.remainingQty, 0);
  } finally {
    if (orderId) {
      await AuditLog.deleteMany({ entityId: String(orderId) });
      await Order.findByIdAndDelete(orderId);
    }
    await Notification.deleteMany({ createdAt: { $gte: testStart }, message: /__TEST_/ });
    if (batchEarlyId) await Batch.findByIdAndDelete(batchEarlyId);
    if (batchLateId) await Batch.findByIdAndDelete(batchLateId);
    await Medicine.findByIdAndDelete(med._id);
  }
});

test('3. Cashier Shift Open & Close Reconciliation, Reorder Suggestions & Backup Export/Restore', async () => {
  // Ensure no leftover open shift for admin during test
  const existingShift = await CashShift.findOne({ cashierId: adminUser._id, status: 'open' }).lean();
  let testShiftId = null;

  try {
    if (!existingShift) {
      const openRes = await apiFetch('/shifts/open', adminToken, {
        method: 'POST',
        body: JSON.stringify({ openingBalance: 500, notes: '__TEST_SHIFT__' }),
      });
      assert.equal(openRes.status, 201);
      testShiftId = openRes.body._id;

      const closeRes = await apiFetch('/shifts/close', adminToken, {
        method: 'POST',
        body: JSON.stringify({ closingBalance: 500 }),
      });
      assert.equal(closeRes.status, 200);
      assert.equal(closeRes.body.status, 'closed');
    }

    const reorderRes = await apiFetch('/reports/reorder-suggestions', adminToken);
    assert.equal(reorderRes.status, 200);
    assert.ok(Array.isArray(reorderRes.body.suggestions));

    const exportRes = await apiFetch('/backup/export', adminToken);
    assert.equal(exportRes.status, 200);
    assert.ok(exportRes.body.collections);

    const restoreRes = await apiFetch('/backup/restore', adminToken, {
      method: 'POST',
      body: JSON.stringify({ collections: exportRes.body.collections }),
    });
    assert.equal(restoreRes.status, 200);
    // Existing records must not be duplicated or overwritten
    assert.equal(restoreRes.body.insertedCounts.medicines, 0);
  } finally {
    if (testShiftId) await CashShift.findByIdAndDelete(testShiftId);
    await AuditLog.deleteMany({ entity: 'Backup', timestamp: { $gte: new Date(Date.now() - 60000) } });
  }
});

