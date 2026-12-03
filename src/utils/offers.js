export const normalizeOfferId = (value) => {
  if (value == null) return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value.toHexString === "function") return value.toHexString();
  if (value.$oid != null) return normalizeOfferId(value.$oid);
  if (value._id != null) return normalizeOfferId(value._id);
  if (value.id != null) return normalizeOfferId(value.id);
  return "";
};

export const isOfferLive = (offer, now = new Date()) => {
  const current = new Date(now).getTime();
  const validFrom = new Date(offer?.validFrom).getTime();
  const validTo = new Date(offer?.validTo).getTime();
  return Boolean(
    offer?.isActive &&
    Number.isFinite(current) &&
    Number.isFinite(validFrom) &&
    Number.isFinite(validTo) &&
    current >= validFrom &&
    current <= validTo
  );
};

export const applyOffer = (price, offer) => {
  const basePrice = Math.max(0, Number(price) || 0);
  const value = Math.max(0, Number(offer?.value) || 0);
  let discount = offer?.discountType === "PERCENTAGE"
    ? basePrice * value / 100
    : offer?.discountType === "FLAT"
      ? value
      : 0;

  if (offer?.maxDiscount != null && Number.isFinite(Number(offer.maxDiscount))) {
    discount = Math.min(discount, Math.max(0, Number(offer.maxDiscount)));
  }

  discount = Math.min(basePrice, Math.round(discount));
  return { final: Math.max(0, Math.round(basePrice - discount)), discount };
};

const valuesMatch = (left, right) => {
  const leftId = normalizeOfferId(left);
  const rightId = normalizeOfferId(right);
  if (leftId && rightId && leftId === rightId) return true;
  const leftText = typeof left === "string" ? left.trim().toLowerCase() : "";
  const rightText = typeof right === "string" ? right.trim().toLowerCase() : "";
  return Boolean(leftText && rightText && leftText === rightText);
};

export const getProductOffer = (product, offers = [], basePrice) => {
  const productId = normalizeOfferId(product?.id ?? product?._id);
  const productCategories = [product?.categoryId, product?.categoryId?._id, product?.category]
    .filter(Boolean);

  return (Array.isArray(offers) ? offers : [])
    .filter((offer) => offer?.offerType === "AUTOMATIC" && isOfferLive(offer))
    .filter((offer) => {
      if (offer.target === "PRODUCTS") {
        return (offer.applicableProducts || []).some((id) => normalizeOfferId(id) === productId);
      }
      if (offer.target === "CATEGORIES" || offer.target === "CATEGORY") {
        return (offer.applicableCategories || []).some((category) =>
          productCategories.some((productCategory) => valuesMatch(category, productCategory))
        );
      }
      return false;
    })
    .map((offer) => ({ offer, ...applyOffer(basePrice, offer) }))
    .sort((a, b) => b.discount - a.discount)[0] || null;
};

export const offerLabel = (offer) => offer?.discountType === "PERCENTAGE"
  ? `${Number(offer.value) || 0}% OFF`
  : `₹${Number(offer?.value) || 0} OFF`;
