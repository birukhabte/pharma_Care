const mongoose = require('mongoose');

/**
 * Run an async callback inside a MongoDB transaction when supported (replica set / mongos).
 * Falls back cleanly to non-transactional execution on standalone MongoDB instances.
 */
async function withTransaction(fn) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } catch (err) {
    const msg = String(err?.message || '');
    const isStandaloneUnsupported =
      err?.code === 20 ||
      msg.includes('Transaction numbers are only allowed on a replica set member or mongos') ||
      msg.includes('does not support transactions');
    if (isStandaloneUnsupported) {
      return await fn(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
}

module.exports = withTransaction;

