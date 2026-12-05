const express = require('express');
const router = express.Router();
const Prescription = require('../models/Prescription');
const Medicine = require('../models/Medicine');
const StockMovement = require('../models/StockMovement');
const authenticate = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');
const withTransaction = require('../utils/withTransaction');

// Get all prescriptions
router.get('/', authenticate, checkPermission('prescriptions', 'read'), async (req, res) => {
  try {
    const { status, search, page = 1, limit = 50 } = req.query;
    
    const query = {};
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { prescriptionNumber: { $regex: search, $options: 'i' } },
        { patientName: { $regex: search, $options: 'i' } },
        { doctorName: { $regex: search, $options: 'i' } }
      ];
    }

    const prescriptions = await Prescription.find(query)
      .populate('customerId', 'name phone')
      .populate('filledBy', 'fullName')
      .sort({ issueDate: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Prescription.countDocuments(query);

    res.json({
      prescriptions,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      total: count
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get prescription by ID
router.get('/:id', authenticate, checkPermission('prescriptions', 'read'), async (req, res) => {
  try {
    const prescription = await Prescription.findById(req.params.id)
      .populate('customerId')
      .populate('filledBy', 'fullName')
      .populate('medicines.medicineId');
    
    if (!prescription) {
      return res.status(404).json({ message: 'Prescription not found' });
    }
    res.json(prescription);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create prescription
router.post('/', authenticate, checkPermission('prescriptions', 'create'), async (req, res) => {
  try {
    const payload = { ...req.body };
    if (!payload.prescriptionNumber || !String(payload.prescriptionNumber).trim()) {
      const count = await Prescription.countDocuments();
      payload.prescriptionNumber = `RX-${String(count + 1).padStart(4, '0')}`;
    }
    const prescription = new Prescription(payload);
    const newPrescription = await prescription.save();
    res.status(201).json(newPrescription);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Update prescription
router.put('/:id', authenticate, checkPermission('prescriptions', 'update'), async (req, res) => {
  try {
    const prescription = await Prescription.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!prescription) {
      return res.status(404).json({ message: 'Prescription not found' });
    }
    res.json(prescription);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Fill or partially fill prescription
router.patch('/:id/fill', authenticate, checkPermission('prescriptions', 'update'), async (req, res) => {
  try {
    const { saleId, status: requestedStatus, deductStock = true } = req.body || {};
    const targetStatus = requestedStatus === 'partially_filled' ? 'partially_filled' : 'filled';

    const updated = await withTransaction(async (session) => {
      const sOpt = session ? { session } : {};
      const prescription = await Prescription.findById(req.params.id).session(session || null);
      if (!prescription) {
        const err = new Error('Prescription not found');
        err.status = 404;
        throw err;
      }
      if (!['pending', 'partially_filled'].includes(prescription.status)) {
        const err = new Error(`Cannot fill prescription with status '${prescription.status}'`);
        err.status = 400;
        throw err;
      }
      if (prescription.expiryDate && new Date(prescription.expiryDate) < new Date()) {
        const err = new Error('Cannot dispense an expired prescription');
        err.status = 400;
        throw err;
      }

      if (targetStatus === 'filled' && deductStock) {
        for (const item of prescription.medicines || []) {
          if (!item.medicineId || !item.quantity) continue;
          const med = await Medicine.findOneAndUpdate(
            { _id: item.medicineId, stockQty: { $gte: item.quantity } },
            { $inc: { stockQty: -item.quantity } },
            { new: true, ...sOpt }
          );
          if (!med) {
            const err = new Error(`Insufficient stock for prescribed medicine: ${item.medicineName}`);
            err.status = 400;
            throw err;
          }
          const prevStock = med.stockQty + item.quantity;
          await StockMovement.create([{
            medicineId: med._id,
            type: 'out',
            quantity: item.quantity,
            previousStock: prevStock,
            newStock: med.stockQty,
            reason: `Prescription ${prescription.prescriptionNumber} dispensed`,
            referenceType: 'prescription',
            referenceId: prescription._id,
            referenceNumber: prescription.prescriptionNumber,
            performedBy: req.user.id,
          }], sOpt);
        }
      }

      prescription.status = targetStatus;
      prescription.filledDate = new Date();
      prescription.filledBy = req.user.id;
      if (saleId) prescription.saleId = saleId;
      await prescription.save(sOpt);
      return prescription;
    });

    res.json(updated);
  } catch (error) {
    res.status(error.status || 400).json({ message: error.message });
  }
});

// Delete prescription
router.delete('/:id', authenticate, checkPermission('prescriptions', 'delete'), async (req, res) => {
  try {
    const prescription = await Prescription.findByIdAndDelete(req.params.id);
    if (!prescription) {
      return res.status(404).json({ message: 'Prescription not found' });
    }
    res.json({ message: 'Prescription deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
// Commit on 2024-06-4 at 13:13
// Commit on 2024-06-15 at 16:14
// Commit on 2024-06-18 at 10:54
// Commit on 2024-06-24 at 17:50
// Commit on 2024-06-10 at 16:43
