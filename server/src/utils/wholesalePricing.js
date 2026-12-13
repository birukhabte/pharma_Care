const WholesalePricingRule = require('../models/WholesalePricingRule');

/**
 * Validate that bulk_tier rows do not overlap or leave gaps.
 * Valid example: 1-49, 50-99, 100+ (null maxQty).
 */
function validateBulkTiers(tiers = []) {
  if (!Array.isArray(tiers) || tiers.length === 0) return { valid: true };
  const sorted = [...tiers]
    .map((t) => ({
      minQty: Number(t.minQty),
      maxQty: t.maxQty === null || t.maxQty === undefined || t.maxQty === '' ? null : Number(t.maxQty),
      unitPrice: Number(t.unitPrice)
    }))
    .sort((a, b) => a.minQty - b.minQty);

  for (let i = 0; i < sorted.length; i++) {
    const cur = sorted[i];
    if (!Number.isFinite(cur.minQty) || cur.minQty < 1) {
      return { valid: false, error: `Tier ${i + 1}: minQty must be at least 1` };
    }
    if (!Number.isFinite(cur.unitPrice) || cur.unitPrice <= 0) {
      return { valid: false, error: `Tier ${i + 1}: unitPrice must be above 0` };
    }
    if (cur.maxQty !== null && cur.maxQty < cur.minQty) {
      return { valid: false, error: `Tier ${cur.minQty}-${cur.maxQty}: maxQty must be >= minQty` };
    }
    if (i < sorted.length - 1) {
      if (cur.maxQty === null) {
        return { valid: false, error: `Open-ended tier (${cur.minQty}+) must be the final tier` };
      }
      const next = sorted[i + 1];
      if (next.minQty <= cur.maxQty) {
        return { valid: false, error: `Tiers overlap between ${cur.minQty}-${cur.maxQty} and ${next.minQty}-${next.maxQty ?? '+'}` };
      }
      if (next.minQty !== cur.maxQty + 1) {
        return { valid: false, error: `Gap between tiers ${cur.minQty}-${cur.maxQty} and ${next.minQty}-${next.maxQty ?? '+'}` };
      }
    }
  }
  return { valid: true, sorted };
}

/**
 * Calculate effective unit price for a wholesale product given quantity & optional customer.
 * Precedence:
 * 1. Active customer-specific price (customer ID or customer group)
 * 2. Active promotion (percentage or fixed discount)
 * 3. Matching quantity tier (bulk_tier)
 * 4. Base wholesalePrice
 */
async function calculateWholesaleUnitPrice({
  wholesalerId,
  wholesaleProduct,
  quantity,
  wholesaleCustomerId = null,
  customerGroup = null,
  now = new Date()
}) {
  const basePrice = Number(wholesaleProduct.wholesalePrice || 0);
  const rules = await WholesalePricingRule.find({
    wholesalerId,
    wholesaleProductId: wholesaleProduct._id,
    isActive: true
  }).lean();

  const validRules = rules.filter((r) => {
    if (r.validFrom && new Date(r.validFrom) > now) return false;
    if (r.validTo && new Date(r.validTo) < now) return false;
    if (quantity < (r.minQty || 1)) return false;
    if (r.maxQty !== null && r.maxQty !== undefined && quantity > r.maxQty) return false;
    return true;
  });

  const applyRule = (rule) => {
    if (rule.unitPrice !== null && rule.unitPrice !== undefined) {
      return Number(rule.unitPrice);
    }
    if (rule.discountPercent > 0) {
      return Number(Math.max(0, basePrice * (1 - rule.discountPercent / 100)).toFixed(2));
    }
    if (rule.discountAmount > 0) {
      return Number(Math.max(0, basePrice - rule.discountAmount).toFixed(2));
    }
    return basePrice;
  };

  if (wholesaleCustomerId || customerGroup) {
    const customerRules = validRules
      .filter(
        (r) =>
          r.ruleType === 'customer_specific' &&
          ((wholesaleCustomerId && String(r.wholesaleCustomerId) === String(wholesaleCustomerId)) ||
            (customerGroup && r.customerGroup && r.customerGroup.toLowerCase() === customerGroup.toLowerCase()))
      )
      .sort((a, b) => (b.minQty || 1) - (a.minQty || 1));
    if (customerRules.length > 0) {
      const unitPrice = applyRule(customerRules[0]);
      return { unitPrice, basePrice, appliedRule: customerRules[0], ruleSource: 'customer_specific' };
    }
  }

  const promoRules = validRules
    .filter((r) => r.ruleType === 'promotional')
    .sort((a, b) => applyRule(a) - applyRule(b));
  if (promoRules.length > 0) {
    const unitPrice = applyRule(promoRules[0]);
    return { unitPrice, basePrice, appliedRule: promoRules[0], ruleSource: 'promotional' };
  }

  const bulkRules = validRules
    .filter((r) => r.ruleType === 'bulk_tier')
    .sort((a, b) => (b.minQty || 1) - (a.minQty || 1));
  if (bulkRules.length > 0) {
    const unitPrice = applyRule(bulkRules[0]);
    return { unitPrice, basePrice, appliedRule: bulkRules[0], ruleSource: 'bulk_tier' };
  }

  return { unitPrice: basePrice, basePrice, appliedRule: null, ruleSource: 'base_price' };
}

module.exports = { calculateWholesaleUnitPrice, validateBulkTiers };
