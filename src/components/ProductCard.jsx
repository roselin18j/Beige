
import { money } from "../data/products.js";
import { Heart, Star } from "lucide-react";
import { Wishlist } from "../redux/slices/commonSlice.jsx";
import { useDispatch, useSelector } from "react-redux";
import { selectAuthUser, selectIsLogin } from "../redux/slices/authSlices.jsx";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAppContext } from "../context/AppContext.jsx";
import { applyOffer } from "../utils/offers.js";
import VariantSwatch from "./VariantSwatch.jsx";
import { imageSet, sizedImage } from "../utils/imageUrl.js";

export function ProductArt({ product }) {
  return (
    <img
      src={sizedImage(product.image, 600)}
      srcSet={imageSet(product.image, [300, 450, 600, 900])}
      sizes="(min-width: 1024px) 300px, 46vw"
      decoding="async"
      alt={product.name}
      loading="lazy"
      onError={(event) => {
        event.currentTarget.style.visibility = "hidden";
      }}
      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
    />
  );
}

export default function ProductCard({ product: p, saved }) {
  const { open, toggleWishlist } = useAppContext();
  const startingPrice = Math.min(...p.variants.map((variant) => variant.price));

  const hasOffer = p.offer === true || p.offer === "yes";
  const deal = hasOffer
    ? {
      name: p.offerName,
      label:
        p.discountType === "PERCENTAGE"
          ? `${Number(p.offerValue) || 0}% OFF`
          : `₹${Number(p.offerValue) || 0} OFF`,
      ...applyOffer(startingPrice, {
        discountType: p.discountType,
        value: p.offerValue,
      }),
    }
    : null;
  const showDeal = Boolean(deal && deal.discount > 0);

  const shades = p.variants.filter((variant) => variant.color || variant.swatchUrl);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const userData = useSelector(selectAuthUser);
  const isLogin = useSelector(selectIsLogin);

  const handleHeart = async (product) => {
    try {
      const token = localStorage.getItem("token");

      if (!isLogin || !token || !userData?.id) {
        navigate("/login");
        return toast.error("Please login");
      }

      const payload = {
        type: "post",
        userId: userData.id,
        productId: product.id,
        email: userData.email,
      };

      await dispatch(Wishlist(payload)).unwrap();
      toggleWishlist(product.id);
    } catch (error) {
      console.log("error", error);
    }
  };

  const soldOut = p.variants.length > 0 && p.variants.every(({ stock }) => stock <= 0);
  const optionText = shades.length
    ? `${shades.length} ${shades.length === 1 ? "shade" : "shades"}`
    : p.variants.map(({ label }) => label).filter((label) => label !== "Default").join(" / ");

  return (
    <article className="group flex min-w-0 flex-col">
      <div className="relative overflow-hidden rounded-2xl bg-[#f4ede3]">
        <button type="button" onClick={() => open("product", p.id)} aria-label={`View ${p.name}`} className="block aspect-square w-full overflow-hidden">
          <ProductArt product={p} />
        </button>
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5 text-[12px] font-semibold">
          {soldOut && <span className="rounded-full bg-ink px-2.5 py-1 text-white">Sold out</span>}
          {showDeal && <span className="rounded-full bg-[#9c4f3c] px-2.5 py-1 text-white">{deal.label}</span>}
          {p.tag && <span className="rounded-full bg-white/95 px-2.5 py-1 text-mocha">{p.tag}</span>}
        </div>
        <button type="button" onClick={() => handleHeart(p)} aria-label={`Save ${p.name}`} aria-pressed={saved}
          className={`absolute right-2.5 top-2.5 flex size-10 items-center justify-center rounded-full bg-white/95 shadow-sm transition ${saved ? "text-[#9c4f3c]" : "text-mocha hover:text-[#9c4f3c]"}`}>
          <Heart size={18} strokeWidth={1.6} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="flex flex-1 flex-col pt-3.5">
        <div className="flex items-center justify-between gap-2 text-[13px] text-muted">
          <span className="truncate">{p.category}</span>
          {p.reviewCount > 0 && (
            <span className="flex shrink-0 items-center gap-1" aria-label={`Rated ${p.averageRating.toFixed(1)} from ${p.reviewCount} reviews`}>
              <Star size={13} fill="currentColor" className="text-[#b9853a]" />{p.averageRating.toFixed(1)} ({p.reviewCount})
            </span>
          )}
        </div>
        <button type="button" onClick={() => open("product", p.id)}
          className="mt-1 line-clamp-2 text-left text-[15px] font-medium leading-snug text-ink hover:underline sm:text-[16px]">
          {p.name}
        </button>
        <div className="mt-2 flex min-h-5 items-center gap-2 text-[13px] text-muted">
          {shades.slice(0, 5).map((variant) => (
            <VariantSwatch key={variant.id} color={variant.color} image={variant.swatchUrl} className="size-4"
              title={variant.shadeCode ? `${variant.label} · ${variant.shadeCode}` : variant.label} />
          ))}
          <span className="truncate">{optionText}</span>
        </div>
        {showDeal && (
          <p className="mt-2 text-[13px] leading-snug text-[#9c4f3c]">
            {[deal.name, Number(p.minItems) > 1 && `min ${p.minItems} items`,
              p.offerValidTo && `ends ${new Date(p.offerValidTo).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`]
              .filter(Boolean).join(" · ")}
          </p>
        )}

        {/* mt-auto keeps prices on one line across a row */}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
          <p className="flex items-baseline gap-1.5">
            {p.variants.length > 1 && <span className="text-[13px] text-muted">From</span>}
            <strong className="text-[17px] font-semibold text-ink">{money(showDeal ? deal.final : startingPrice)}</strong>
            {showDeal && <s className="text-[13px] text-muted">{money(startingPrice)}</s>}
          </p>
          <button type="button" onClick={() => open("product", p.id)}
            className="min-h-9 rounded-full border border-mocha px-4 text-[13px] font-medium text-mocha transition hover:bg-mocha hover:text-white max-sm:w-full">
            {soldOut ? "View" : "Shop now"}
          </button>
        </div>
      </div>
    </article>
  );
}
