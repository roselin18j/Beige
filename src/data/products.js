
// import { env } from "../utils/env";
// import { store } from "../redux/store";
// import { productList } from "../redux/slices/commonSlice";

// const toNumber = (value, fallback = 0) => {
//   const parsed = Number(String(value ?? "").replace(/[^\d.]/g, ""));
//   return Number.isFinite(parsed) ? parsed : fallback;
// };

// const splitOptions = (value) =>
//   String(value || "")
//     .split(/[,|/]/)
//     .map((option) => option.trim())
//     .filter(Boolean);

// const getImageUrl = (value) => {
//   if (typeof value === "string") return value.trim();
//   if (!value || typeof value !== "object") return "";

//   for (const key of ["media", "url", "secure_url", "image", "imageUrl", "src"]) {
//     const url = getImageUrl(value[key]);
//     if (url) return url;
//   }

//   return "";
// };

// const normalizeImageUrl = (value) => {
//   const url = getImageUrl(value);

//   if (!url || /^(https?:|data:|blob:)/i.test(url)) return url;

//   if (url.startsWith("//")) return `https:${url}`;

//   return `${env.api_base_url}/${url.replace(/^\/+/, "")}`;
// };

// export const normalizeProduct = (item) => {
//   const sizes = splitOptions(item.size);
//   const shades = splitOptions(item.shade);

//   const options = sizes.length
//     ? sizes
//     : shades.length
//       ? shades
//       : ["Default"];

//   const price = toNumber(
//     item.final_price || item.discount_price || item.price
//   );

//   return {
//     id: String(item._id || item.id),
//     categoryId: item.categoryId,
//     name: item.productname || item.name || "Unnamed product",
//     category: item.subCategory || item.category || "Beauty",
//     tag: item.tag || "",

//     image: normalizeImageUrl(
//       (Array.isArray(item.productimages)
//         ? item.productimages
//         : [item.productimages]
//       )
//         .map(getImageUrl)
//         .find(Boolean) || item.image
//     ),

//     description: item.description || "",

//     variants: options.map((label, index) => ({
//       id: String(item._id || item.id) + "-" + index,
//       label,
//       ...(shades.includes(label)
//         ? { color: item.shadeColor || "#A58B70" }
//         : {}),
//       price,
//       stock: Number(item.quantity) || 0,
//     })),
//   };
// };


// export const getallProduct = async () => {
//   try {
//     const response = await store.dispatch(productList()).unwrap();

//     const products = response.products || [];

//     return products.map(normalizeProduct);

//   } catch (error) {
//     console.error("Product API error:", error);
//     return [];
//   }
// };

// export const categories = [
//   "All products",
//   "Skin care",
//   "Body care",
//   "Hair care",
//   "Makeup",
//   "Nails",
//   "Perfume",
// ];

// export const FREE_SHIPPING_THRESHOLD = 1499;

// export const money = (n = 0) =>
//   "₹" + Number(n).toLocaleString("en-IN");



import { env } from "../utils/env";
import { store } from "../redux/store";
import { productList } from "../redux/slices/commonSlice";

const toNumber = (value, fallback = 0) => {
  const parsed = Number(String(value ?? "").replace(/[^\d.]/g, ""));
  return Number.isFinite(parsed) ? parsed : fallback;
};

const splitOptions = (value) =>
  String(value || "")
    .split(/[,|/]/)
    .map((option) => option.trim())
    .filter(Boolean);

const getImageUrl = (value) => {
  if (typeof value === "string") return value.trim();
  if (!value || typeof value !== "object") return "";

  for (const key of ["media", "url", "secure_url", "image", "imageUrl", "src"]) {
    const url = getImageUrl(value[key]);
    if (url) return url;
  }

  return "";
};

const normalizeImageUrl = (value) => {
  const url = getImageUrl(value);

  if (!url || /^(https?:|data:|blob:)/i.test(url)) return url;

  if (url.startsWith("//")) return `https:${url}`;

  return `${env.api_base_url}/${url.replace(/^\/+/, "")}`;
};

export const normalizeProductVariants = (item) => {
  const sizes = splitOptions(item.size);
  const shades = splitOptions(item.shade);

  const options = sizes.length ? sizes : shades.length ? shades : ["Default"];

  const price = toNumber(item.sellingPrice || item.discount_price || item.final_price || item.price);
  const realVariants = item.sellableVariants || [];
  return realVariants.length ? realVariants.map((variant) => ({
    id: variant.id,
    label: variant.label,
    sku: variant.sku || "",
    color: variant.color,
    shadeCode: variant.shadeCode,
    swatchUrl: normalizeImageUrl(variant.swatchUrl),
    price: variant.price == null ? price : toNumber(variant.price),
    stock: Number(variant.stock) || 0,
  })) : options.map((label, index) => ({
    id: `${item._id || item.id}-${index}`,
    label,
    ...(shades.includes(label) && !sizes.length ? { color: item.shadeColor || "#A58B70" } : {}),
    price,
    stock: Number(item.quantity) || 0,
  }));
};

export const normalizeProduct = (item) => {
  const variants = normalizeProductVariants(item);
  return {
    id: String(item._id || item.id),
    productType: item.productType,
    slug: item.slug || "",
    sku: item.sku || "",
    metaTitle: item.metaTitle || "",
    metaDescription: item.metaDescription || "",
    categoryId: item.categoryId,
    name: item.productname || item.name || "Unnamed product",
    category: item.subCategory || item.category || "Beauty",
    tag: item.tag || "",

    image: normalizeImageUrl(
      (Array.isArray(item.productimages)
        ? item.productimages
        : [item.productimages]
      )
        .map(getImageUrl)
        .find(Boolean) || item.image
    ),

    description: item.description || "",
    howToUse: item.howToUse || "",
    ingredientList: item.ingredientList || [],
    skinTypes: item.skinTypes || [],
    concerns: item.concerns || [],
    looks: item.looks || [],
    averageRating: Number(item.averageRating) || 0,
    reviewCount: Number(item.reviewCount) || 0,
    price: Math.min(...variants.map((variant) => variant.price)),

    // ---- Offer fields from GET /user/products ----
    offer: item.offer === "yes",
    offerId: item.offerId || "",
    offerName: item.offerName || "",
    offerType: item.offerType || "",
    offerTarget: item.offerTarget || "",
    discountType: item.discountType || "",
    offerValue: Number(item.offerValue) || 0,
    minItems: Number(item.minItems) || 1,
    offerValidTo: item.offerValidTo || "",

    variants,
  };
};

export const getallProduct = async () => {
  try {
    const response = await store.dispatch(productList()).unwrap();

    const products = response.products || [];

    return products.map(normalizeProduct);
  } catch (error) {
    console.error("Product API error:", error);
    throw error;
  }
};

export const categories = [
  "All products",
  "Skin care",
  "Body care",
  "Hair care",
  "Makeup",
  "Nails",
  "Perfume",
];

export const FREE_SHIPPING_THRESHOLD = 1499;

export const money = (n = 0) => "₹" + Number(n).toLocaleString("en-IN");
