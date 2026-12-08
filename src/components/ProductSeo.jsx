import { useEffect } from "react";

const BRAND = "Beige";

// Head tags for a product page: title, description, canonical URL, Open Graph and schema.org
// Product data (JSON-LD). Everything is restored when the product view closes.
function setTag(selector, create, attribute, value, changes) {
  let element = document.head.querySelector(selector);
  const created = !element;
  if (created) {
    element = create();
    document.head.appendChild(element);
  }
  const previous = element.getAttribute(attribute);
  element.setAttribute(attribute, value);
  changes.push(() => (created ? element.remove() : previous === null ? element.removeAttribute(attribute) : element.setAttribute(attribute, previous)));
}

function plainText(html) {
  const element = document.createElement("div");
  element.innerHTML = String(html || "");
  return (element.textContent || "").replace(/\s+/g, " ").trim();
}

export default function ProductSeo({ product }) {
  useEffect(() => {
    if (!product) return undefined;
    const url = `${window.location.origin}/products/${encodeURIComponent(product.slug || product.id)}`;
    const title = product.metaTitle || `${product.name} | ${BRAND}`;
    const description = (product.metaDescription || plainText(product.description)).slice(0, 160);
    const image = product.image ? new URL(product.image, window.location.origin).href : undefined;
    const inStock = (product.variants || []).some(({ stock }) => stock > 0);
    const prices = (product.variants || []).map(({ price }) => Number(price)).filter(Number.isFinite);

    document.head.querySelectorAll("[data-beige-product-head]").forEach((element) => element.remove());
    const defaults = document.head.querySelector("meta[data-beige-default-title]");
    if (defaults && !document.head.querySelector("title")) document.title = defaults.content;
    const defaultDescription = document.head.querySelector("meta[data-beige-default]");
    if (defaultDescription) defaultDescription.name = "description";
    const changes = [];
    const previousTitle = document.title;
    document.title = title;
    changes.push(() => { document.title = previousTitle; });

    const named = (name) => () => { const element = document.createElement("meta"); element.setAttribute("name", name); return element; };
    const property = (name) => () => { const element = document.createElement("meta"); element.setAttribute("property", name); return element; };
    if (description) setTag('meta[name="description"]', named("description"), "content", description, changes);
    setTag('link[rel="canonical"]', () => Object.assign(document.createElement("link"), { rel: "canonical" }), "href", url, changes);
    setTag('meta[property="og:title"]', property("og:title"), "content", title, changes);
    setTag('meta[property="og:url"]', property("og:url"), "content", url, changes);
    setTag('meta[property="og:type"]', property("og:type"), "content", "product", changes);
    if (description) setTag('meta[property="og:description"]', property("og:description"), "content", description, changes);
    if (image) setTag('meta[property="og:image"]', property("og:image"), "content", image, changes);

    const data = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      url,
      brand: { "@type": "Brand", name: BRAND },
      ...(description ? { description } : {}),
      ...(image ? { image: [image] } : {}),
      ...(product.sku ? { sku: product.sku } : {}),
      ...(product.category ? { category: product.category } : {}),
      ...(prices.length ? {
        offers: {
          "@type": "AggregateOffer",
          priceCurrency: "INR",
          lowPrice: Math.min(...prices),
          highPrice: Math.max(...prices),
          offerCount: prices.length,
          availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          url,
        },
      } : {}),
      ...(product.reviewCount > 0 ? {
        aggregateRating: { "@type": "AggregateRating", ratingValue: Number(product.averageRating.toFixed(1)), reviewCount: product.reviewCount },
      } : {}),
    };
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.dataset.productSeo = "true";
    // Escape "<" so product text can never close the script element.
    script.textContent = JSON.stringify(data).replace(/</g, "\\u003c");
    document.head.appendChild(script);
    changes.push(() => script.remove());

    return () => changes.reverse().forEach((undo) => undo());
  }, [product]);

  return null;
}
