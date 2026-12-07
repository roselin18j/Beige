import { Fragment, useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { cmsApi } from "../api/cms";
import { useAppContext } from "../context/AppContext";
import Hero from "./Hero";
import CmsBannerCarousel from "./CmsBannerCarousel";
import ServiceStrip from "./ServiceStrip";
import Shop from "./Shop";
import ProductCard from "./ProductCard";

const defaultSections = [
  { sectionKey: "HERO_BANNER", title: "Care for you. Every day.", description: "Thoughtful essentials for skin, body and hair. Find your everyday ritual with Beige." },
  { sectionKey: "COLLECTIONS", title: "Your daily essentials", description: "Skin first. Care always." },
  { sectionKey: "SKINAI_PROMO", title: "Understand your skin", description: "Get a personalized routine for your skin." },
  { sectionKey: "LOOKAI_PROMO", title: "Find your perfect look", description: "Explore beauty looks made for you." },
  { sectionKey: "BESTSELLERS", title: "Our bestsellers", description: "Discover customer favourites." },
  { sectionKey: "TESTIMONIALS", title: "What customers say", description: "Your care, beautifully simple." },
  { sectionKey: "BLOG", title: "From our beauty journal", description: "Read the latest from Beige." },
];

function ContentSection({ section, onOpen }) {
  const { sectionKey, title, subtitle, description, buttonText, link } = section;
  if (sectionKey === "COLLECTIONS") {
    return <Shop section={section} />;
  }
  if (sectionKey === "BLOG") {
    return <BlogPreview section={section} />;
  }
  if (sectionKey === "SKINAI_PROMO" || sectionKey === "LOOKAI_PROMO") {
    const modal = sectionKey === "SKINAI_PROMO" ? "skinTest" : "tryOn";
    return <FeatureSection section={section} onOpen={() => onOpen(modal)} buttonFallback={modal === "skinTest" ? "TAKE THE SKIN TEST" : "TRY A LOOK"} />;
  }
  if (sectionKey === "BESTSELLERS") {
    return <BestSellersSection section={section} />;
  }
  if (sectionKey === "TESTIMONIALS") {
    return <FeatureSection section={section} />;
  }
  return <FeatureSection section={section} />;
}

function FeatureSection({ section, onOpen, buttonFallback }) {
  const { title, subtitle, description, image, mobileImage, link, buttonText } = section;
  const settings = section.settings || {};
  const isCentered = settings.textAlignment === "center";
  return <section className="px-[7%] py-12 max-sm:px-4 sm:py-16" style={{ backgroundColor: settings.backgroundColor || "#f0e5d3" }}>
    <div className={`mx-auto grid max-w-6xl items-center gap-8 ${image ? "md:grid-cols-2" : "md:grid-cols-1"}`}>
      <div className={`${isCentered ? "text-center" : "text-left"} ${image && settings.textAlignment === "right" ? "md:order-2" : ""}`}>
        {subtitle && <p className="text-xs uppercase tracking-[0.18em] text-[#a17c6d]">{subtitle}</p>}
        <h2 className="mt-2 font-serif text-3xl text-ink sm:text-4xl">{title}</h2>
        {description && <p className={`mt-3 text-sm leading-6 text-[#746960] ${isCentered ? "mx-auto max-w-2xl" : "max-w-xl"}`}>{description}</p>}
        {onOpen ? <button type="button" onClick={onOpen} className="mt-5 bg-mocha px-6 py-3 text-xs tracking-wider text-white">{buttonText || buttonFallback || "Learn more"}</button> : link && <a href={link} className="mt-5 inline-block bg-mocha px-6 py-3 text-xs tracking-wider text-white">{buttonText || "Learn more"}</a>}
      </div>
      {image && <picture className={settings.textAlignment === "right" ? "md:order-1" : ""}>
        {mobileImage && <source media="(max-width: 767px)" srcSet={mobileImage} />}
        <img src={image} alt={title || "Beige skincare"} className="max-h-[420px] min-h-[220px] w-full object-cover" loading="lazy" />
      </picture>}
    </div>
  </section>;
}

function BestSellersSection({ section }) {
  const { products = [], wishlist = [] } = useAppContext();
  const limit = Math.min(Math.max(Number(section.settings?.limit) || 8, 1), 24);
  const columns = Math.min(Math.max(Number(section.settings?.columns) || 4, 2), 6);
  const gridColumns = columns === 2 ? "grid-cols-2" : columns === 3 ? "grid-cols-2 lg:grid-cols-3" : columns === 5 ? "grid-cols-2 lg:grid-cols-5" : columns === 6 ? "grid-cols-2 lg:grid-cols-6" : "grid-cols-2 lg:grid-cols-4";
  return <section className="bg-[#fffdfa] px-[7%] py-12 max-sm:px-4">
    {section.image && <picture className="mb-7 block">{section.mobileImage && <source media="(max-width: 767px)" srcSet={section.mobileImage} />}<img src={section.image} alt={section.title || "Bestselling skincare"} className="h-48 w-full object-cover sm:h-64" loading="lazy" /></picture>}
    <div className="mb-7 text-center"><p className="text-xs uppercase tracking-[0.18em] text-mocha">{section.subtitle}</p><h2 className="mt-2 font-serif text-3xl text-ink">{section.title}</h2><p className="mx-auto mt-3 max-w-2xl text-sm text-[#746960]">{section.description}</p></div>
    {products.length > 0 && <div className={`grid ${gridColumns} gap-x-5 gap-y-7 max-sm:gap-x-3`}>{products.slice(0, limit).map((product) => <ProductCard key={product.id} product={product} saved={wishlist.includes(String(product.id))} />)}</div>}
    {section.buttonText && <div className="mt-8 text-center"><a href={/^\/(collections|products)(\/|$)/i.test(section.link || "") ? "#shop" : section.link || "#shop"} className="inline-block border-b border-mocha pb-2 text-xs text-ink">{section.buttonText}</a></div>}
  </section>;
}

function BlogPreview({ section }) {
  const [blogs, setBlogs] = useState([]);
  useEffect(() => {
    let mounted = true;
    cmsApi.blogs().then((result) => { if (mounted) setBlogs(result?.blogs || []); }).catch(() => {});
    return () => { mounted = false; };
  }, []);
  return <section className="bg-[#fffdfa] px-[7%] py-14 max-sm:px-4">
    {(section.image || section.mobileImage) && <picture className="mb-7 block">{section.mobileImage && <source media="(max-width: 767px)" srcSet={section.mobileImage} />}<img src={section.image || section.mobileImage} alt={section.title || "Beige beauty journal"} className="h-48 w-full object-cover sm:h-64" loading="lazy" /></picture>}
    <div className="mb-6 flex items-end justify-between gap-4">
      <div><p className="text-[10px] font-bold tracking-[0.2em] text-mocha">{section.subtitle || "THE BEIGE JOURNAL"}</p><h2 className="mt-2 font-serif text-3xl text-ink">{section.title}</h2>{section.description && <p className="mt-2 text-sm text-[#746960]">{section.description}</p>}</div>
      <Link to={section.link || "/blogs"} className="shrink-0 border-b border-mocha pb-1 text-xs text-ink">{section.buttonText || "All articles"}</Link>
    </div>
    {blogs.length > 0 && <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{blogs.slice(0, 3).map((blog) => <Link key={blog._id} to={`/blogs/${blog.slug}`} className="overflow-hidden border border-line bg-white">
      {blog.coverImage && <img src={blog.coverImage} alt="" className="h-48 w-full object-cover" />}
      <div className="p-4"><h3 className="font-serif text-xl text-ink">{blog.title}</h3><p className="mt-2 line-clamp-3 text-sm leading-6 text-[#746960]">{blog.excerpt || blog.content}</p></div>
    </Link>)}</div>}
  </section>;
}

export default function CmsHome() {
  const [sections, setSections] = useState(defaultSections);
  const [banners, setBanners] = useState([]);
  const { open, aiAvailability } = useAppContext();
  const loadContent = useCallback(async () => {
    const [homeResult, bannerResult] = await Promise.allSettled([cmsApi.home(), cmsApi.banners()]);
    if (homeResult.status === "fulfilled" && Array.isArray(homeResult.value?.sections)) {
      setSections(homeResult.value.configured === false ? defaultSections : homeResult.value.sections);
    }
    if (bannerResult.status === "fulfilled") setBanners(bannerResult.value?.banners || []);
  }, []);
  useEffect(() => {
    const refreshOnFocus = () => { loadContent(); };
    loadContent();
    window.addEventListener("focus", refreshOnFocus);
    return () => window.removeEventListener("focus", refreshOnFocus);
  }, [loadContent]);
  return <>
    <main>
      {sections.filter(({ sectionKey }) => (
        (sectionKey !== "SKINAI_PROMO" || aiAvailability?.skinEnabled) &&
        (sectionKey !== "LOOKAI_PROMO" || aiAvailability?.lookEnabled)
      )).map((section) => <Fragment key={section.sectionKey}>
        {section.sectionKey === "HERO_BANNER" ? <Hero section={section} /> : <ContentSection section={section} onOpen={open} />}
        {section.sectionKey === "HERO_BANNER" && <><ServiceStrip /><CmsBannerCarousel banners={banners} /></>}
      </Fragment>)}
      {!sections.some((section) => section.sectionKey === "HERO_BANNER") && <><ServiceStrip /><CmsBannerCarousel banners={banners} /></>}
    </main>
  </>;
}
