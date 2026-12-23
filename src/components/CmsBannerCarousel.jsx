import { useEffect, useState } from "react";
import { sizedImage } from "../utils/imageUrl.js";

export default function CmsBannerCarousel({ banners = [] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  useEffect(() => {
    if (banners.length < 2) return undefined;
    const timer = window.setInterval(() => setActiveIndex((index) => (index + 1) % banners.length), 5000);
    return () => window.clearInterval(timer);
  }, [banners.length]);
  if (!banners.length) return null;
  const banner = banners[activeIndex];
  const image = <picture>
    {banner.mobileImage && <source media="(max-width: 767px)" srcSet={sizedImage(banner.mobileImage, 800)} />}
    <img src={sizedImage(banner.desktopImage, 1600)} alt={banner.title || "Beige promotion"} className="h-[240px] w-full object-cover sm:h-[360px]" />
  </picture>;
  return <section aria-label="Current promotions" className="relative overflow-hidden bg-[#eee5db]">
    {banner.link ? <a href={banner.link} aria-label={banner.title || "View promotion"}>{image}</a> : image}
    {banner.title && <span className="absolute bottom-4 right-5 rounded bg-black/35 px-3 py-2 text-xs tracking-wide text-white">{banner.title}</span>}
    {banners.length > 1 && <div className="absolute bottom-4 left-5 flex gap-2" aria-label="Choose banner">
      {banners.map((item, index) => <button key={item._id || index} type="button" aria-label={`Show banner ${index + 1}`} aria-current={index === activeIndex} onClick={() => setActiveIndex(index)} className={`h-2.5 w-2.5 rounded-full border border-white ${index === activeIndex ? "bg-white" : "bg-black/30"}`} />)}
    </div>}
  </section>;
}
