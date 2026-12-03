
// src/utils/offers.js

/**
 * Convert MongoDB ObjectId, populated objects, or IDs into strings.
 */
export const normalizeOfferId = (value) => {
  if (value == null) return "";

  if (
    typeof value === "string" ||
    typeof value === "number"
  ) {
    return String(value).trim();
  }

  if (typeof value.toHexString === "function") {
    return value.toHexString();
  }

  if (value.$oid != null) {
    return normalizeOfferId(value.$oid);
  }

  if (value._id != null) {
    return normalizeOfferId(value._id);
  }

  if (value.id != null) {
    return normalizeOfferId(value.id);
  }

  return "";
};

/**
 * Check whether an offer is active and within its validity period.
 */
export const isOfferLive = (offer, now = new Date()) => {
  if (!offer || offer.isActive !== true) {
    return false;
  }

  const current = new Date(now).getTime();
  const validFrom = new Date(offer.validFrom).getTime();
  const validTo = new Date(offer.validTo).getTime();

  return (
    Number.isFinite(current) &&
    Number.isFinite(validFrom) &&
    Number.isFinite(validTo) &&
    current >= validFrom &&
    current <= validTo
  );
};

/**
 * Calculate percentage or flat discount.
 */
export const applyOffer = (price, offer) => {
  const originalPrice = Math.max(0, Number(price) || 0);
  const value = Math.max(0, Number(offer?.value) || 0);

  let discount = 0;

  switch (String(offer?.discountType || "").toUpperCase()) {
    case "PERCENTAGE":
      discount = (originalPrice * value) / 100;
      break;

    case "FLAT":
      discount = value;
      break;

    default:
      return {
        original: originalPrice,
        discount: 0,
        final: originalPrice,
      };
  }

  // Apply maximum discount limit when configured.
  if (
    offer?.maxDiscount != null &&
    Number.isFinite(Number(offer.maxDiscount))
  ) {
    discount = Math.min(
      discount,
      Math.max(0, Number(offer.maxDiscount))
    );
  }

  // Discount cannot exceed the original price.
  discount = Math.min(originalPrice, discount);

  // Keep currency precision to two decimal places.
  discount = Math.round(discount * 100) / 100;

  const finalPrice = Math.max(
    0,
    Math.round((originalPrice - discount) * 100) / 100
  );

  return {
    original: originalPrice,
    discount,
    final: finalPrice,
  };
};

/**
 * Compare IDs or category names.
 */
const valuesMatch = (left, right) => {
  const leftId = normalizeOfferId(left);
  const rightId = normalizeOfferId(right);

  if (leftId && rightId && leftId === rightId) {
    return true;
  }

  const leftText =
    typeof left === "string"
      ? left.trim().toLowerCase()
      : "";

  const rightText =
    typeof right === "string"
      ? right.trim().toLowerCase()
      : "";

  return Boolean(
    leftText &&
    rightText &&
    leftText === rightText
  );
};

/**
 * Get category identifiers from normalized or raw products.
 */
const getProductCategoryIds = (product) => {
  return [
    product?.categoryId,
    product?.categoryId?._id,
    product?.categoryId?.id,

    product?.categoryRef,
    product?.categoryRef?._id,

    product?.category,
    product?.category?._id,
    product?.category?.id,
  ].filter(Boolean);
};

/**
 * Check whether an automatic offer applies to a product.
 */
const isProductEligible = (product, offer) => {
  const target = String(
    offer?.target || ""
  ).toUpperCase();

  const productId = normalizeOfferId(
    product?.id ?? product?._id
  );

  // Product-specific offer.
  if (target === "PRODUCT" || target === "PRODUCTS") {
    if (!productId) return false;

    return (
      Array.isArray(offer.applicableProducts) &&
      offer.applicableProducts.some(
        (id) => normalizeOfferId(id) === productId
      )
    );
  }

  // Category-specific offer.
  if (target === "CATEGORY" || target === "CATEGORIES") {
    const productCategories = getProductCategoryIds(product);

    if (!productCategories.length) return false;

    return (
      Array.isArray(offer.applicableCategories) &&
      offer.applicableCategories.some((categoryId) =>
        productCategories.some((productCategory) =>
          valuesMatch(categoryId, productCategory)
        )
      )
    );
  }

  return false;
};

/**
 * Find the best applicable automatic offer for a product.
 *
 * Returns:
 * {
 *   offer,
 *   original,
 *   discount,
 *   final
 * }
 *
 * Returns null if no offer applies.
 */
export const getProductOffer = (
  product,
  offers = [],
  basePrice,
  now = new Date()
) => {
  if (!product || !Array.isArray(offers)) {
    return null;
  }

  const price = Number(basePrice);

  if (!Number.isFinite(price) || price <= 0) {
    return null;
  }

  const matchingOffers = offers
    .filter((offer) => {
      return (
        String(offer?.offerType || "").toUpperCase() ===
          "AUTOMATIC" &&
        isOfferLive(offer, now)
      );
    })
    .filter((offer) => isProductEligible(product, offer))
    .map((offer) => ({
      offer,
      ...applyOffer(price, offer),
    }))
    .filter((item) => item.discount > 0)
    // Apply only the best discount; do not stack offers.
    .sort((a, b) => b.discount - a.discount);

  return matchingOffers[0] || null;
};

/**
 * Display offer label.
 */
export const offerLabel = (offer) => {
  if (!offer) return "";

  const value = Number(offer.value) || 0;

  switch (String(offer.discountType || "").toUpperCase()) {
    case "PERCENTAGE":
      return `${value}% OFF`;

    case "FLAT":
      return `₹${value} OFF`;

    case "FREE_SHIPPING":
      return "FREE SHIPPING";

    default:
      return "SPECIAL OFFER";
  }
};

/**
 * Return offer end date for display.
 */
export const formatOfferEndDate = (offer) => {
  if (!offer?.validTo) return "";

  const date = new Date(offer.validTo);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

/**
 * Get active automatic offers from API response.
 */
export const getLiveAutomaticOffers = (
  offers = [],
  now = new Date()
) => {
  if (!Array.isArray(offers)) return [];

  return offers.filter(
    (offer) =>
      String(offer?.offerType || "").toUpperCase() ===
        "AUTOMATIC" &&
      isOfferLive(offer, now)
  );
};


// Display-only. The server must recompute at checkout.
export const getProductDeal = (product, unitPrice, quantity = 1) => {
  const hasOffer = product?.offer === true || product?.offer === "yes";
  if (!hasOffer) return null;

  const qty = Math.max(1, Number(quantity) || 1);
  if (qty < (Number(product.minItems) || 1)) return null;

  const price = Number(unitPrice) || 0;
  const { final, discount } = applyOffer(price, {
    discountType: product.discountType,
    value: product.offerValue,
  });
  if (discount <= 0) return null;

  return {
    name: product.offerName,
    label:
      product.discountType === "PERCENTAGE"
        ? `${Number(product.offerValue) || 0}% OFF`
        : `₹${Number(product.offerValue) || 0} OFF`,
    validTo: product.offerValidTo,
    minItems: Number(product.minItems) || 1,
    unitOriginal: price,
    unitDiscount: discount,
    unitFinal: final,
    lineOriginal: price * qty,
    lineDiscount: discount * qty,
    lineFinal: final * qty,
  };
};
