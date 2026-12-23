import { useAppContext } from "../context/AppContext.jsx";
import { money } from "../data/products.js";
import { imageSet, sizedImage } from "../utils/imageUrl.js";

const HERO_IMAGE = "https://res.cloudinary.com/dtsmoqlll/image/upload/v1798011236/skincare/beige-covers/home-all-products.jpg";

export default function Hero({ section = {} }) {
  const { products, open } = useAppContext();
  // The Landing Page Builder controls the hero itself.
  const image = section.image || HERO_IMAGE;
  const mobileImage = section.mobileImage || image;
  const title = section.title || "Care for you. Every day.";
  const [titleLead, ...titleRest] = title.split("\n");
  const centered = section.settings?.textAlignment === "center";
  const featured = products.filter((product) => product.image).slice(0, 3);
  const scrollToShop = () => document.getElementById("shop")?.scrollIntoView({ block: "start" });

  return (
    <section className="bg-[#f0e5d3]">
      <div className="grid md:grid-cols-2">
        <div className={`flex flex-col justify-center py-12 max-md:order-2 max-md:px-5 md:py-16 md:pl-[max(clamp(16px,4vw,40px),calc((100vw-1240px)/2))] md:pr-12 ${centered ? "items-center text-center" : "items-start text-left"}`}>
          <p className="eyebrow">{section.subtitle || "Skin. Body. Hair."}</p>
          <h1 className="mt-4 max-w-[12em] font-serif text-[clamp(36px,5vw,68px)] leading-[1.05] tracking-[-0.02em] text-ink">
            {titleLead}
            {titleRest.length > 0 && <><br /><em className="font-normal text-mocha">{titleRest.join(" ")}</em></>}
          </h1>
          <p className="mt-5 max-w-[30em] text-[17px] leading-relaxed text-[#665a50] max-md:text-[16px]">
            {section.description || "Thoughtful essentials for skin, body and hair. Find your everyday ritual with Beige."}
          </p>
          <button type="button" className="btn-primary mt-8"
            onClick={() => section.link && !/^\/(collections|products)(\/|$)/i.test(section.link)
              ? (window.location.href = section.link) : scrollToShop()}>
            {section.buttonText || "Explore the collection"}
          </button>
          {featured.length > 0 && (
            <ul className="mt-10 grid w-full max-w-[460px] grid-cols-3 gap-3 text-left">
              {featured.map((product) => (
                <li key={product.id}>
                  <button type="button" onClick={() => open("product", product.id)} className="group block w-full text-left">
                    <img src={sizedImage(product.image, 300)} alt="" className="aspect-square w-full rounded-xl object-cover" />
                    <span className="mt-2 block truncate text-[13px] text-ink group-hover:underline">{product.name}</span>
                    <span className="text-[13px] font-semibold text-mocha">{money(product.price)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="relative min-h-[300px] overflow-hidden bg-[#e0d0bd] sm:min-h-[380px] md:min-h-[600px]">
          <picture>
            <source media="(max-width: 767px)" srcSet={sizedImage(mobileImage, 800)} />
            <img src={sizedImage(image, 1200)} srcSet={imageSet(image, [800, 1200, 1600])} sizes="50vw" fetchpriority="high"
              alt={section.title || "Beige skincare collection"} className="absolute inset-0 h-full w-full object-cover" />
          </picture>
          {section.settings?.overlay && <div className="absolute inset-0 bg-black/10" />}
        </div>
      </div>
    </section>
  );
}
