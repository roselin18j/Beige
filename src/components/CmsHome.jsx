import { Fragment, useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { cmsApi } from "../api/cms";
import { useAppContext } from "../context/AppContext";
import Hero from "./Hero";
import CmsBannerCarousel from "./CmsBannerCarousel";
import ServiceStrip from "./ServiceStrip";
import Shop from "./Shop";
import { imageSet, sizedImage } from "../utils/imageUrl";
import { onFocusRefresh } from "../utils/onFocusRefresh";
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
    return <FeatureSection section={section} flip={modal === "tryOn"} onOpen={() => onOpen(modal)} buttonFallback={modal === "skinTest" ? "TAKE THE SKIN TEST" : "TRY A LOOK"} />;
  }
  if (sectionKey === "BESTSELLERS") {
    return <BestSellersSection section={section} />;
  }
  if (sectionKey === "TESTIMONIALS") {
    return <FeatureSection section={section} />;
  }
  return <FeatureSection section={section} />;
}

function FeatureSection({ section, onOpen, buttonFallback, flip = false }) {
  const { title, subtitle, description, image, mobileImage, link, buttonText } = section;
  const settings = section.settings || {};
  const isCentered = settings.textAlignment === "center";
  const imageFirst = image && (flip || settings.textAlignment === "right");
  return <section className="py-14 max-sm:py-10" style={{ backgroundColor: settings.backgroundColor || "#f0e5d3" }}>
    <div className={`page-shell grid items-center gap-x-16 gap-y-8 ${image ? "md:grid-cols-2" : ""}`}>
      <div className={`flex flex-col ${isCentered ? "items-center text-center" : "items-start"} ${imageFirst ? "md:order-2" : ""}`}>
        {subtitle && <p className="eyebrow">{subtitle}</p>}
        <h2 className="section-title mt-2">{title}</h2>
        {description && <p className="mt-4 max-w-[32em] text-[16px] leading-relaxed text-[#665a50]">{description}</p>}
        {onOpen ? <button type="button" onClick={onOpen} className="btn-primary mt-7">{buttonText || buttonFallback || "Learn more"}</button>
          : link && <a href={link} className="btn-primary mt-7">{buttonText || "Learn more"}</a>}
      </div>
      {image && <picture className={`max-md:order-first ${imageFirst ? "md:order-1" : ""}`}>
        {mobileImage && <source media="(max-width: 767px)" srcSet={sizedImage(mobileImage, 800)} />}
        <img src={sizedImage(image, 1000)} alt={title || "Beige skincare"} className="aspect-[4/3] w-full rounded-3xl object-cover" loading="lazy" />
      </picture>}
    </div>
  </section>;
}

function SectionBanner({ section, children }) {
  const { image, mobileImage } = section;
  if (!image && !mobileImage) return <div className="mb-8">{children}</div>;
  return <div className="mb-8 grid items-center overflow-hidden rounded-3xl bg-cream md:grid-cols-[1fr_minmax(0,440px)]">
    <div className="flex flex-col justify-center p-8 max-sm:p-6">{children}</div>
    <picture className="max-md:order-first">
      {mobileImage && <source media="(max-width: 767px)" srcSet={imageSet(mobileImage, [500, 800, 1200]) || mobileImage} sizes="100vw" />}
      {/* Shown whole, at its own proportions: a fixed height would cut products off. */}
      <img src={sizedImage(image || mobileImage, 900)} srcSet={imageSet(image || mobileImage, [450, 900, 1200])} sizes="440px" alt="" className="block h-auto w-full" loading="lazy" />
    </picture>
  </div>;
}

function BestSellersSection({ section }) {
  const { products = [], wishlist = [] } = useAppContext();
  const limit = Math.min(Math.max(Number(section.settings?.limit) || 8, 1), 24);
  // Best reviewed first; products without reviews keep the catalogue order.
  const picks = [...products].sort((a, b) => b.averageRating * b.reviewCount - a.averageRating * a.reviewCount).slice(0, limit);
  if (!picks.length) return null;
  return <section className="bg-white py-14 max-sm:py-10">
    <div className="page-shell">
      <SectionBanner section={section}>
        {section.subtitle && <p className="eyebrow">{section.subtitle}</p>}
        <h2 className="section-title mt-2">{section.title}</h2>
        <p className="mt-3 max-w-[32em] text-[16px] leading-relaxed text-muted">{section.description}</p>
        {section.buttonText && <a href={/^\/(collections|products)(\/|$)/i.test(section.link || "") ? "#shop" : section.link || "#shop"} className="btn-outline mt-6 self-start">{section.buttonText}</a>}
      </SectionBanner>
      <div className="no-scrollbar grid snap-x auto-cols-[minmax(240px,1fr)] grid-flow-col gap-6 overflow-x-auto pb-2 lg:auto-cols-[calc((100%-72px)/4)] max-sm:auto-cols-[68%] max-sm:gap-3.5" tabIndex={0} role="group" aria-label={section.title}>
        {picks.map((product) => <div key={product.id} className="flex snap-start [&>article]:w-full"><ProductCard product={product} saved={wishlist.includes(String(product.id))} /></div>)}
      </div>
    </div>
  </section>;
}

function BlogPreview({ section }) {
  const [blogs, setBlogs] = useState([]);
  useEffect(() => {
    let mounted = true;
    cmsApi.blogs().then((result) => { if (mounted) setBlogs(result?.blogs || []); }).catch(() => {});
    return () => { mounted = false; };
  }, []);
  return <section className="bg-white py-14 max-sm:py-10">
    <div className="page-shell">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-2xl"><p className="eyebrow">{section.subtitle || "The Beige journal"}</p><h2 className="section-title mt-2">{section.title}</h2>
          {section.description && <p className="mt-2 text-[16px] leading-relaxed text-muted">{section.description}</p>}</div>
        <Link to={section.link || "/blogs"} className="btn-outline shrink-0">{section.buttonText || "All articles"}</Link>
      </div>
      {blogs.length > 0 && <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{blogs.slice(0, 3).map((blog) => <Link key={blog._id} to={`/blogs/${blog.slug}`} className="group">
        <img src={sizedImage(blog.coverImage || section.image, 700)} alt="" loading="lazy" className="aspect-[3/2] w-full rounded-2xl bg-sand object-cover" />
        <h3 className="mt-4 font-serif text-[21px] leading-snug text-ink group-hover:underline">{blog.title}</h3>
        <p className="mt-2 line-clamp-2 text-[15px] leading-relaxed text-muted">{blog.excerpt || blog.content}</p>
      </Link>)}</div>}
    </div>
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
    loadContent();
    return onFocusRefresh(loadContent);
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
