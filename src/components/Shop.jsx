import { useEffect, useRef, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import ProductCard from "./ProductCard.jsx";
import { money } from "../data/products";
import { sizedImage } from "../utils/imageUrl.js";
import { useAppContext } from "../context/AppContext.jsx";

const tagFilters = [
  { key: "skinTypes", label: "Skin type" },
  { key: "concerns", label: "Concern" },
  { key: "looks", label: "Look" },
];
const defaultFilters = { skinTypes: "", concerns: "", looks: "", maxPrice: "", rating: "" };
const sorters = {
  price_low: (a, b) => a.price - b.price,
  price_high: (a, b) => b.price - a.price,
  rating: (a, b) => b.averageRating - a.averageRating || b.reviewCount - a.reviewCount,
};
export const gridColumns = {
  2: "grid-cols-2", 3: "grid-cols-2 lg:grid-cols-3", 4: "grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
  5: "grid-cols-2 md:grid-cols-3 lg:grid-cols-5", 6: "grid-cols-2 md:grid-cols-3 lg:grid-cols-6",
};
const displayTag = (value) => value.toLowerCase().replace(/[_-]/g, " ");

export default function Shop({ section = {} }) {
  const {
    category,
    setCategory: onCategory,
    search,
    setSearch: onSearch,
    visibleProducts,
    products: allProducts,
    categories,
    wishlist,
  } = useAppContext();
  const [filters, setFilters] = useState(defaultFilters);
  const [showFilters, setShowFilters] = useState(false);
  const [sort, setSort] = useState("");
  const activeFilters = Object.values(filters).filter(Boolean).length;
  const matching = visibleProducts.filter((product) =>
    tagFilters.every(({ key }) => !filters[key] || product[key].includes(filters[key])) &&
    (!filters.maxPrice || product.price <= Number(filters.maxPrice)) &&
    (!filters.rating || product.averageRating >= Number(filters.rating))
  );
  const products = sorters[sort] ? [...matching].sort(sorters[sort]) : matching;
  const updateFilter = (event) => {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
  };
  const tabsRef = useRef(null);
  const columns = Math.min(Math.max(Number(section.settings?.columns) || 4, 2), 6);

  // Show a few full rows first; a new category, search, filter or sort starts from the top again.
  const pageSize = columns * (columns < 4 ? 4 : 3);
  const listKey = JSON.stringify([category, search, filters, sort]);
  const [page, setPage] = useState({ listKey, count: 1 });
  const limit = pageSize * (page.listKey === listKey ? page.count : 1);
  const shown = products.slice(0, limit);
  const gridRef = useRef(null);
  const focusFrom = useRef(null);
  const loadMore = () => {
    focusFrom.current = shown.length;
    setPage({ listKey, count: limit / pageSize + 1 });
  };

  // Keyboard and screen-reader users continue from the first new product.
  useEffect(() => {
    if (focusFrom.current === null) return;
    gridRef.current?.children[focusFrom.current]?.querySelector("button, a")?.focus({ preventScroll: true });
    focusFrom.current = null;
  }, [limit]);

  // keep the selected pill in view when it changes
  useEffect(() => {
    tabsRef.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
  }, [category]);

  // Each category is pictured with one of its own products.
  const tiles = categories.map((name) => {
    const items = name === "All products" ? allProducts : allProducts.filter((product) => product.category === name);
    const cover = name === "All products" ? section.image || section.mobileImage || items.at(-1)?.image : items.find(({ image }) => image)?.image;
    return { name, count: items.length, cover };
  });
  const link = section.link || "";
  const buttonHref = /^\/(collections|products)(\/|$)/i.test(link) || !link ? "#shop" : link;

  return (
    <section id="shop" className="scroll-mt-[72px] bg-white py-14 max-sm:py-10">
      <div className="page-shell">
        <div className="mb-8 max-w-2xl">
          <p className="eyebrow">{section.subtitle || "Everyday care, curated"}</p>
          <h2 className="section-title mt-2">{section.title || "Your daily essentials"}</h2>
          <p className="mt-2 text-[16px] leading-relaxed text-muted">{section.description || "Skin first. Care always."}</p>
        </div>

        {allProducts.length > 0 && (
          <div ref={tabsRef} role="group" aria-label="Product categories"
            className="no-scrollbar mb-8 flex snap-x gap-4 overflow-x-auto py-1 max-sm:-mx-4 max-sm:scroll-px-4 max-sm:gap-3 max-sm:px-4">
            {tiles.map(({ name, count, cover }) => {
              const active = category === name;
              return (
                <button key={name} type="button" data-active={active} aria-pressed={active} onClick={() => onCategory(name)}
                  className={`flex min-w-[200px] flex-1 snap-start items-center gap-3.5 rounded-2xl border p-2.5 pr-4 text-left transition sm:max-w-[320px] ${active ? "border-mocha bg-cream" : "border-line bg-white hover:border-mocha"}`}>
                  {cover ? <img src={sizedImage(cover, 200)} alt="" loading="lazy" className="size-16 shrink-0 rounded-xl object-cover" />
                    : <span className="size-16 shrink-0 rounded-xl bg-sand" />}
                  <span><b className="block text-[15px] font-semibold text-ink">{name}</b>
                    <span className="text-[13px] text-muted">{count} {count === 1 ? "product" : "products"}</span></span>
                </button>
              );
            })}
          </div>
        )}

        <div className="mb-6 flex flex-wrap items-center gap-3">
          <label className="field flex flex-1 items-center gap-2 max-sm:basis-full sm:max-w-[340px]">
            <Search size={18} strokeWidth={1.8} className="shrink-0 text-muted" />
            <input type="search" placeholder="Search products" aria-label="Search products" value={search}
              onChange={(event) => onSearch(event.target.value)} className="w-full bg-transparent outline-none placeholder:text-muted" />
          </label>
          <button type="button" aria-expanded={showFilters} onClick={() => setShowFilters((shown) => !shown)} className="field flex items-center gap-2 font-medium">
            <SlidersHorizontal size={16} />Filters{activeFilters > 0 && ` (${activeFilters})`}
          </button>
          <select aria-label="Sort products" value={sort} onChange={(event) => setSort(event.target.value)} className="field max-sm:flex-1">
            <option value="">Featured</option>
            <option value="price_low">Price: low to high</option>
            <option value="price_high">Price: high to low</option>
            <option value="rating">Top rated</option>
          </select>
          <p role="status" className="ml-auto text-[14px] text-muted max-sm:w-full">{products.length} {products.length === 1 ? "product" : "products"}</p>
        </div>

        {showFilters && (
          <div className="mb-8 rounded-2xl bg-cream p-5">
            <div className="grid grid-cols-2 gap-4 text-[14px] font-medium lg:grid-cols-5">
              {tagFilters.map(({ key, label }) => {
                const options = [...new Set(allProducts.flatMap((product) => product[key]))].sort();
                return (
                  <label key={key}>{label}
                    <select name={key} value={filters[key]} onChange={updateFilter} className="field mt-1.5 w-full font-normal capitalize">
                      <option value="">Any</option>
                      {options.map((tag) => <option key={tag} value={tag}>{displayTag(tag)}</option>)}
                    </select>
                  </label>
                );
              })}
              <label>Maximum price
                <select name="maxPrice" value={filters.maxPrice} onChange={updateFilter} className="field mt-1.5 w-full font-normal">
                  <option value="">Any price</option>
                  {[300, 500, 1000, 1500, 2000].map((amount) => <option key={amount} value={amount}>{money(amount)}</option>)}
                </select>
              </label>
              <label>Minimum rating
                <select name="rating" value={filters.rating} onChange={updateFilter} className="field mt-1.5 w-full font-normal">
                  <option value="">Any rating</option>
                  {[3, 4, 5].map((rating) => <option key={rating} value={rating}>{rating} stars</option>)}
                </select>
              </label>
            </div>
            <button type="button" onClick={() => setFilters(defaultFilters)} className="mt-4 text-[14px] font-medium text-mocha underline underline-offset-4">Clear filters</button>
          </div>
        )}

        <div ref={gridRef} className={`grid ${gridColumns[columns]} gap-x-6 gap-y-10 max-sm:gap-x-3.5 max-sm:gap-y-8`}>
          {shown.map((product) => <ProductCard key={product.id} product={product} saved={wishlist.includes(String(product.id))} />)}
          {products.length === 0 && (
            <p className="col-span-full py-16 text-center text-[16px] text-muted">
              {allProducts.length ? "No products found. Try another search, category or filter." : "Loading products…"}
            </p>
          )}
        </div>
        {products.length > 0 && (
          <div className="mt-12 flex flex-col items-center gap-4">
            <p role="status" className="text-[14px] text-muted">Showing {shown.length} of {products.length} products</p>
            {shown.length < products.length && (
              <>
                <div aria-hidden="true" className="h-1 w-48 overflow-hidden rounded-full bg-sand">
                  <div className="h-full rounded-full bg-mocha transition-[width] duration-300" style={{ width: `${(shown.length / products.length) * 100}%` }} />
                </div>
                <button type="button" onClick={loadMore} className="btn-outline">Load more products</button>
              </>
            )}
          </div>
        )}
        {section.buttonText && buttonHref !== "#shop" && <div className="mt-10 text-center"><a href={buttonHref} className="btn-outline">{section.buttonText}</a></div>}
      </div>
    </section>
  );
}
