require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');
const UnitHierarchy = require('../models/UnitHierarchy');
const WholesaleUnit = require('../models/WholesaleUnit');
const Wholesaler = require('../models/Wholesaler');

const DEFAULT_HIERARCHIES = [
  {
    medicineType: 'Tablets',
    baseUnit: 'Tablet',
    defaultSellingUnit: 'Box',
    levels: [
      { name: 'Strip', conversionFactor: 10 },
      { name: 'Box', conversionFactor: 100 },
      { name: 'Carton', conversionFactor: 2000 }
    ]
  },
  {
    medicineType: 'Capsules',
    baseUnit: 'Capsule',
    defaultSellingUnit: 'Box',
    levels: [
      { name: 'Strip', conversionFactor: 10 },
      { name: 'Box', conversionFactor: 100 },
      { name: 'Carton', conversionFactor: 2000 }
    ]
  },
  {
    medicineType: 'Syrup',
    baseUnit: 'ml',
    defaultSellingUnit: 'Bottle',
    levels: [
      { name: 'Bottle', conversionFactor: 100 },
      { name: 'Box', conversionFactor: 1200 },
      { name: 'Carton', conversionFactor: 2400 }
    ]
  },
  {
    medicineType: 'Suspension',
    baseUnit: 'ml',
    defaultSellingUnit: 'Bottle',
    levels: [
      { name: 'Bottle', conversionFactor: 100 },
      { name: 'Box', conversionFactor: 1200 },
      { name: 'Carton', conversionFactor: 2400 }
    ]
  },
  {
    medicineType: 'Oral Drops',
    baseUnit: 'ml',
    defaultSellingUnit: 'Bottle',
    levels: [
      { name: 'Bottle', conversionFactor: 30 },
      { name: 'Box', conversionFactor: 300 },
      { name: 'Carton', conversionFactor: 1200 }
    ]
  },
  {
    medicineType: 'Eye Drops',
    baseUnit: 'Drop',
    defaultSellingUnit: 'Bottle',
    levels: [
      { name: 'Bottle', conversionFactor: 100 },
      { name: 'Box', conversionFactor: 1000 },
      { name: 'Carton', conversionFactor: 4000 }
    ]
  },
  {
    medicineType: 'Ear Drops',
    baseUnit: 'Drop',
    defaultSellingUnit: 'Bottle',
    levels: [
      { name: 'Bottle', conversionFactor: 100 },
      { name: 'Box', conversionFactor: 1000 },
      { name: 'Carton', conversionFactor: 4000 }
    ]
  },
  {
    medicineType: 'Injections',
    baseUnit: 'ml',
    defaultSellingUnit: 'Box',
    levels: [
      { name: 'Vial/Ampoule', conversionFactor: 5 },
      { name: 'Box', conversionFactor: 50 },
      { name: 'Carton', conversionFactor: 500 }
    ]
  },
  {
    medicineType: 'Creams',
    baseUnit: 'Gram',
    defaultSellingUnit: 'Tube',
    levels: [
      { name: 'Tube', conversionFactor: 30 },
      { name: 'Box', conversionFactor: 300 },
      { name: 'Carton', conversionFactor: 12000 }
    ]
  },
  {
    medicineType: 'Ointments',
    baseUnit: 'Gram',
    defaultSellingUnit: 'Tube',
    levels: [
      { name: 'Tube', conversionFactor: 30 },
      { name: 'Box', conversionFactor: 300 },
      { name: 'Carton', conversionFactor: 12000 }
    ]
  },
  {
    medicineType: 'Gels',
    baseUnit: 'Gram',
    defaultSellingUnit: 'Tube',
    levels: [
      { name: 'Tube', conversionFactor: 30 },
      { name: 'Box', conversionFactor: 300 },
      { name: 'Carton', conversionFactor: 12000 }
    ]
  },
  {
    medicineType: 'Powders',
    baseUnit: 'Gram',
    defaultSellingUnit: 'Box',
    levels: [
      { name: 'Sachet', conversionFactor: 5 },
      { name: 'Box', conversionFactor: 500 },
      { name: 'Carton', conversionFactor: 5000 }
    ]
  },
  {
    medicineType: 'ORS',
    baseUnit: 'Sachet',
    defaultSellingUnit: 'Box',
    levels: [
      { name: 'Box', conversionFactor: 20 },
      { name: 'Carton', conversionFactor: 2000 }
    ]
  },
  {
    medicineType: 'Suppositories',
    baseUnit: 'Suppository',
    defaultSellingUnit: 'Box',
    levels: [
      { name: 'Strip', conversionFactor: 5 },
      { name: 'Box', conversionFactor: 50 },
      { name: 'Carton', conversionFactor: 1000 }
    ]
  },
  {
    medicineType: 'Pessaries',
    baseUnit: 'Pessary',
    defaultSellingUnit: 'Box',
    levels: [
      { name: 'Strip', conversionFactor: 5 },
      { name: 'Box', conversionFactor: 50 },
      { name: 'Carton', conversionFactor: 1000 }
    ]
  },
  {
    medicineType: 'Inhalers',
    baseUnit: 'Dose/Puff',
    defaultSellingUnit: 'Inhaler',
    levels: [
      { name: 'Inhaler', conversionFactor: 200 },
      { name: 'Box', conversionFactor: 2000 },
      { name: 'Carton', conversionFactor: 40000 }
    ]
  },
  {
    medicineType: 'Sprays',
    baseUnit: 'Spray',
    defaultSellingUnit: 'Bottle',
    levels: [
      { name: 'Bottle', conversionFactor: 100 },
      { name: 'Box', conversionFactor: 1000 },
      { name: 'Carton', conversionFactor: 20000 }
    ]
  },
  {
    medicineType: 'Medical Patches',
    baseUnit: 'Patch',
    defaultSellingUnit: 'Box',
    levels: [
      { name: 'Pack', conversionFactor: 10 },
      { name: 'Box', conversionFactor: 100 },
      { name: 'Carton', conversionFactor: 1000 }
    ]
  },
  {
    medicineType: 'Medical Devices',
    baseUnit: 'Piece',
    defaultSellingUnit: 'Box',
    levels: [
      { name: 'Box', conversionFactor: 10 },
      { name: 'Carton', conversionFactor: 200 }
    ]
  },
  {
    medicineType: 'Surgical Gloves',
    baseUnit: 'Pair/Glove',
    defaultSellingUnit: 'Box',
    levels: [
      { name: 'Box', conversionFactor: 50 },
      { name: 'Carton', conversionFactor: 1000 }
    ]
  }
];

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);

  for (const h of DEFAULT_HIERARCHIES) {
    await UnitHierarchy.findOneAndUpdate(
      { wholesalerId: null, medicineType: h.medicineType },
      { $set: { ...h, wholesalerId: null } },
      { upsert: true, new: true }
    );
  }
  console.log(`Seeded ${DEFAULT_HIERARCHIES.length} global unit hierarchies.`);

  // Also ensure all unit names exist in WholesaleUnit for approved wholesalers
  const wholesalers = await Wholesaler.find({}).select('_id').lean();
  const unitMap = new Map();
  for (const h of DEFAULT_HIERARCHIES) {
    if (!unitMap.has(h.baseUnit)) {
      unitMap.set(h.baseUnit, { name: h.baseUnit, defaultConversionFactor: 1, isBaseUnit: true });
    }
    for (const lvl of h.levels) {
      if (!unitMap.has(lvl.name)) {
        unitMap.set(lvl.name, { name: lvl.name, defaultConversionFactor: lvl.conversionFactor, isBaseUnit: false });
      }
    }
  }

  for (const w of wholesalers) {
    for (const u of unitMap.values()) {
      await WholesaleUnit.findOneAndUpdate(
        { wholesalerId: w._id, name: u.name },
        { $setOnInsert: { wholesalerId: w._id, ...u } },
        { upsert: true }
      );
    }
  }
  console.log(`Synced units for ${wholesalers.length} wholesaler(s).`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

