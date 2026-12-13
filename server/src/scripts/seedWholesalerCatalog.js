require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');
const Wholesaler = require('../models/Wholesaler');
const Medicine = require('../models/Medicine');
const Warehouse = require('../models/Warehouse');
const WholesaleProduct = require('../models/WholesaleProduct');
const WholesaleBatch = require('../models/WholesaleBatch');
const WholesalePricingRule = require('../models/WholesalePricingRule');

const CATALOG_SEED = [
  {
    name: 'Amoxicillin 500mg Capsules',
    genericName: 'Amoxicillin',
    category: 'Antibiotics',
    manufacturer: 'EPHARM',
    dosageForm: 'Capsule',
    strength: '500mg',
    schedule: 'H',
    controlled: false,
    efdaRegistrationNumber: 'EFDA-ETH-2025-1001',
    efdaExpiryDate: new Date('2028-12-31'),
    sku: 'WH-AMX-500-BOX',
    barcode: '629100100101',
    baseUnit: 'Capsule',
    sellingUnit: 'Box',
    packConversion: 100,
    wholesalePrice: 420,
    moq: 5,
    qty: 250,
    purchasePrice: 340,
    status: 'active',
    tiers: [
      { minQty: 1, maxQty: 19, unitPrice: 420 },
      { minQty: 20, maxQty: 49, unitPrice: 395 },
      { minQty: 50, maxQty: null, unitPrice: 375 }
    ]
  },
  {
    name: 'Paracetamol 500mg',
    genericName: 'Acetaminophen',
    category: 'Analgesics',
    manufacturer: 'Julphar Ethiopia',
    dosageForm: 'Tablet',
    strength: '500mg',
    schedule: 'OTC',
    controlled: false,
    efdaRegistrationNumber: 'EFDA-ETH-2025-1002',
    efdaExpiryDate: new Date('2029-06-30'),
    sku: 'WH-PARA-500-BOX',
    barcode: '629100100102',
    baseUnit: 'Tablet',
    sellingUnit: 'Box',
    packConversion: 100,
    wholesalePrice: 150,
    moq: 10,
    qty: 500,
    purchasePrice: 115,
    status: 'active',
    tiers: [
      { minQty: 1, maxQty: 49, unitPrice: 150 },
      { minQty: 50, maxQty: 99, unitPrice: 140 },
      { minQty: 100, maxQty: null, unitPrice: 130 }
    ]
  },
  {
    name: 'Azithromycin 500mg Tablets',
    genericName: 'Azithromycin',
    category: 'Antibiotics',
    manufacturer: 'Cadila Pharmaceuticals',
    dosageForm: 'Tablet',
    strength: '500mg',
    schedule: 'H',
    controlled: false,
    efdaRegistrationNumber: 'EFDA-ETH-2025-1003',
    efdaExpiryDate: new Date('2028-09-30'),
    sku: 'WH-AZI-500-PACK',
    barcode: '629100100103',
    baseUnit: 'Tablet',
    sellingUnit: 'Pack',
    packConversion: 30,
    wholesalePrice: 310,
    moq: 5,
    qty: 180,
    purchasePrice: 250,
    status: 'active'
  },
  {
    name: 'Metformin 500mg Tablets',
    genericName: 'Metformin HCl',
    category: 'Antidiabetics',
    manufacturer: 'EPHARM',
    dosageForm: 'Tablet',
    strength: '500mg',
    schedule: 'H',
    controlled: false,
    efdaRegistrationNumber: 'EFDA-ETH-2025-1004',
    efdaExpiryDate: new Date('2029-03-31'),
    sku: 'WH-MET-500-BOX',
    barcode: '629100100104',
    baseUnit: 'Tablet',
    sellingUnit: 'Box',
    packConversion: 100,
    wholesalePrice: 240,
    moq: 10,
    qty: 320,
    purchasePrice: 190,
    status: 'active'
  },
  {
    name: 'Omeprazole 20mg Capsules',
    genericName: 'Omeprazole',
    category: 'Gastrointestinal',
    manufacturer: 'Sino-Ethiop',
    dosageForm: 'Capsule',
    strength: '20mg',
    schedule: 'H',
    controlled: false,
    efdaRegistrationNumber: 'EFDA-ETH-2025-1005',
    efdaExpiryDate: new Date('2028-11-30'),
    sku: 'WH-OME-20-BOX',
    barcode: '629100100105',
    baseUnit: 'Capsule',
    sellingUnit: 'Box',
    packConversion: 100,
    wholesalePrice: 275,
    moq: 5,
    qty: 210,
    purchasePrice: 210,
    status: 'active'
  },
  {
    name: 'Amoxicillin Oral Suspension 250mg/5ml',
    genericName: 'Amoxicillin',
    category: 'Antibiotics',
    manufacturer: 'Julphar Ethiopia',
    dosageForm: 'Suspension',
    strength: '250mg/5ml',
    schedule: 'H',
    controlled: false,
    efdaRegistrationNumber: 'EFDA-ETH-2025-1006',
    efdaExpiryDate: new Date('2028-08-31'),
    sku: 'WH-AMX-SYR-BTL',
    barcode: '629100100106',
    baseUnit: 'Bottle',
    sellingUnit: 'Bottle',
    packConversion: 1,
    wholesalePrice: 95,
    moq: 24,
    qty: 400,
    purchasePrice: 72,
    status: 'active'
  },
  {
    name: 'Insulin Glargine 100 IU/ml',
    genericName: 'Insulin Glargine',
    category: 'Antidiabetics',
    manufacturer: 'Sanofi',
    dosageForm: 'Injection',
    strength: '100 IU/ml',
    schedule: 'H',
    controlled: false,
    coldChain: true,
    efdaRegistrationNumber: 'EFDA-ETH-2025-1007',
    efdaExpiryDate: new Date('2028-05-31'),
    sku: 'WH-INS-100-PACK',
    barcode: '629100100107',
    baseUnit: 'Vial',
    sellingUnit: 'Pack',
    packConversion: 5,
    wholesalePrice: 1850,
    moq: 2,
    qty: 60,
    purchasePrice: 1520,
    status: 'active'
  },
  {
    name: 'Tramadol 50mg Capsules',
    genericName: 'Tramadol HCl',
    category: 'Analgesics',
    manufacturer: 'EPHARM',
    dosageForm: 'Capsule',
    strength: '50mg',
    schedule: 'X',
    controlled: true,
    efdaRegistrationNumber: 'EFDA-ETH-2025-1008',
    efdaExpiryDate: new Date('2028-10-31'),
    sku: 'WH-TRA-50-BOX',
    barcode: '629100100108',
    baseUnit: 'Capsule',
    sellingUnit: 'Box',
    packConversion: 100,
    wholesalePrice: 540,
    moq: 5,
    qty: 90,
    purchasePrice: 430,
    status: 'active'
  }
];

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  const wholesalers = await Wholesaler.find({ status: 'APPROVED' }).lean();
  if (wholesalers.length === 0) {
    console.log('No APPROVED wholesalers found.');
    await mongoose.disconnect();
    return;
  }

  for (const w of wholesalers) {
    let warehouse = await Warehouse.findOne({ wholesalerId: w._id });
    if (!warehouse) {
      warehouse = await Warehouse.create({
        wholesalerId: w._id,
        name: 'Main Addis Warehouse',
        code: 'WH-ADD-01',
        address: w.address || 'Bole, Addis Ababa',
        region: w.region || 'Addis Ababa',
        city: w.city || 'Addis Ababa',
        isDefault: true,
        status: 'active'
      });
    }

    let createdCount = 0;
    for (const item of CATALOG_SEED) {
      let med = await Medicine.findOne({ name: new RegExp(`^${item.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
      if (!med) {
        med = await Medicine.create({
          name: item.name,
          genericName: item.genericName,
          category: item.category,
          manufacturer: item.manufacturer,
          dosageForm: item.dosageForm,
          strength: item.strength,
          schedule: item.schedule,
          controlled: item.controlled,
          efdaRegistrationNumber: item.efdaRegistrationNumber,
          efdaExpiryDate: item.efdaExpiryDate,
          stockQty: 0,
          status: 'active'
        });
      } else if (!med.efdaRegistrationNumber) {
        med.efdaRegistrationNumber = item.efdaRegistrationNumber;
        med.efdaExpiryDate = item.efdaExpiryDate;
        med.strength = item.strength;
        med.manufacturer = item.manufacturer;
        await med.save();
      }

      const existingWp = await WholesaleProduct.findOne({
        wholesalerId: w._id,
        medicineId: med._id,
        unitOfMeasurement: item.sellingUnit
      });
      if (existingWp) continue;

      const packSummary =
        item.packConversion > 1 ? `${item.sellingUnit} of ${item.packConversion}` : item.sellingUnit;

      const wp = await WholesaleProduct.create({
        wholesalerId: w._id,
        medicineId: med._id,
        sku: item.sku,
        barcode: item.barcode,
        brandName: item.name,
        unitOfMeasurement: item.sellingUnit,
        packaging: {
          baseUnit: item.baseUnit,
          levels: item.packConversion > 1 ? [{ name: item.sellingUnit, conversionFactor: item.packConversion }] : [],
          sellingUnit: item.sellingUnit,
          packSummary
        },
        coldChain: Boolean(item.coldChain),
        efdaRegistrationNumber: item.efdaRegistrationNumber,
        efdaExpiryDate: item.efdaExpiryDate,
        prescriptionRequired: item.schedule !== 'OTC',
        wholesalePrice: item.wholesalePrice,
        moq: item.moq,
        availableQty: item.qty,
        reorderLevel: 20,
        status: item.status
      });

      await WholesaleBatch.create({
        wholesalerId: w._id,
        warehouseId: warehouse._id,
        wholesaleProductId: wp._id,
        medicineId: med._id,
        batchNumber: `B-${item.sku}-${new Date().getFullYear()}`,
        manufacturingDate: new Date('2026-01-15'),
        expiryDate: item.efdaExpiryDate,
        purchasePrice: item.purchasePrice,
        sellingPrice: item.wholesalePrice,
        quantity: item.qty,
        availableQty: item.qty,
        supplierName: item.manufacturer,
        status: 'active'
      });

      if (item.tiers?.length) {
        await WholesalePricingRule.insertMany(
          item.tiers.map((t) => ({
            wholesalerId: w._id,
            wholesaleProductId: wp._id,
            ruleType: 'bulk_tier',
            label: `${t.minQty}${t.maxQty ? `-${t.maxQty}` : '+'} tier`,
            minQty: t.minQty,
            maxQty: t.maxQty,
            unitPrice: t.unitPrice,
            isActive: true
          }))
        );
      }
      createdCount++;
    }
    console.log(`Seeded ${createdCount} wholesale products for ${w.businessName}`);
  }

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});

