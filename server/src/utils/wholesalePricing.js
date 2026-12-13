const WholesalePricingRule = require('../models/WholesalePricingRule');

/**
 * Calculate effective unit price for a wholesale product given quantity & optional customer.
 * Precedence: customer_specific -> promotional -> bulk_tier -> base wholesalePrice.
 */
async function calculateWholesaleUnitPrice({
  wholesalerId,
  wholesaleProduct,
  quantity,
  wholesaleCustomerId = null,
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
      return Number((basePrice * (1 - rule.discountPercent / 100)).toFixed(2));
    }
    return basePrice;
  };

  if (wholesaleCustomerId) {
    const customerRules = validRules
      .filter((r) => r.ruleType === 'customer_specific' && String(r.wholesaleCustomerId) === String(wholesaleCustomerId))
      .sort((a, b) => (b.minQty || 1) - (a.minQty || 1));
    if (customerRules.length > 0) {
      const unitPrice = applyRule(customerRules[0]);
      return { unitPrice, basePrice, appliedRule: customerRules[0] };
    }
  }

  const promoRules = validRules
    .filter((r) => r.ruleType === 'promotional')
    .sort((a, b) => applyRule(a) - applyRule(b));
  if (promoRules.length > 0) {
    const unitPrice = applyRule(promoRules[0]);
    return { unitPrice, basePrice, appliedRule: promoRules[0] };
  }

  const bulkRules = validRules
    .filter((r) => r.ruleType === 'bulk_tier')
    .sort((a, b) => (b.minQty || 1) - (a.minQty || 1));
  if (bulkRules.length > 0) {
    const unitPrice = applyRule(bulkRules[0]);
    return { unitPrice, basePrice, appliedRule: bulkRules[0] };
  }

  return { unitPrice: basePrice, basePrice, appliedRule: null };
}

module.exports = { calculateWholesaleUnitPrice };

