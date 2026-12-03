
import { money } from "../data/products.js";
import { Heart, ShoppingBag, Plus } from "lucide-react";
import { Wishlist } from "../redux/slices/commonSlice.jsx";
import { useDispatch, useSelector } from "react-redux";
import { selectAuthUser, selectIsLogin } from "../redux/slices/authSlices.jsx";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAppContext } from "../context/AppContext.jsx";
import { applyOffer } from "../utils/offers.js";

export function ProductArt({ product }) {
  return (
    <img
      src={product.image}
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

  const hasColors = p.variants.some((variant) => variant.color);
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

  return (
    <article className="group min-w-0">
      {/* Image */}
      <div className="relative overflow-hidden">
        <button
          type="button"
          onClick={() => open("product", p.id)}
          aria-label={`View ${p.name}`}
          className="relative flex aspect-square w-full items-center justify-center overflow-hidden bg-[#f1e8dc]"
        >
          {p.tag && (
            <span className="absolute top-2 left-2 z-10 bg-white/90 px-2 py-1 text-[9px] tracking-wide text-mocha">
              {p.tag}
            </span>
          )}

          {showDeal && (
            <span className="absolute bottom-2 left-2 z-10 bg-rose px-2 py-1 text-[9px] tracking-wide text-white">
              {deal.label}
            </span>
          )}

          <ProductArt product={p} />

          <span className="absolute inset-x-0 bottom-0 translate-y-full bg-mocha/90 py-3 text-center text-[10px] tracking-wide text-white transition-transform duration-300 group-hover:translate-y-0">
            Discover product
            <Plus size={12} className="ml-1 inline" />
          </span>
        </button>










        {/* Wishlist */}
        <button
          type="button"
          onClick={() => handleHeart(p)}
          aria-label={`Save ${p.name}`}
          aria-pressed={saved}
          className={`absolute top-2 right-2 flex size-7 items-center justify-center rounded-full bg-white/90 transition-colors ${saved ? "text-rose" : "text-mocha hover:text-rose"
            }`}
        >
          <Heart
            size={15}
            strokeWidth={1.5}
            fill={saved ? "currentColor" : "none"}
          />
        </button>
      </div>

      {/* Category and options */}
      <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-muted">
        <span className="truncate">{p.category}</span>
        <span className="shrink-0">{p.variants.length} options</span>
      </div>

      {/* Name */}
      <button
        type="button"
        onClick={() => open("product", p.id)}
        className="mt-1 block w-full text-left font-serif text-[13px] leading-snug text-ink transition-colors hover:text-mocha"
      >
        {p.name}
      </button>

      {/* Variant colors or sizes */}
      <div className="mt-2 flex min-h-4 items-center gap-2 text-[10px] text-muted">
        {hasColors ? (
          <>
            <div className="flex items-center gap-1">
              {p.variants
                .filter((variant) => variant.color)
                .map((variant) => (
                  <span
                    key={variant.id}
                    title={variant.label}
                    className="size-3 rounded-full border border-black/10"
                    style={{ backgroundColor: variant.color }}
                  />
                ))}
            </div>
            <span>{p.variants.length} shades</span>
          </>
        ) : (
          <span>{p.variants.map((variant) => variant.label).join(" / ")}</span>
        )}
      </div>

      {/* Offer details: only when the product has an offer */}
      {showDeal && (
        <div className="mt-2 border border-rose/20 bg-rose/5 px-2 py-1.5 text-[10px] text-ink">
          <div className="font-medium">{deal.name}</div>
          <div className="flex flex-wrap items-center gap-x-2 text-muted">
            <span>Save {money(deal.discount)}</span>
            {Number(p.minItems) > 1 && <span>Min {p.minItems} items</span>}
            {p.offerValidTo && (
              <span>
                Ends{" "}
                {new Date(p.offerValidTo).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                })}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Price and add */}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2">
        <div className="flex items-center gap-1">
          <span className="text-[9px] text-muted">From</span>
          {showDeal ? (
            <>
              <strong className="text-[11px] font-medium text-rose">
                {money(deal.final)}
              </strong>
              <span className="text-[10px] text-muted line-through">
                {money(startingPrice)}
              </span>
            </>
          ) : (
            <strong className="text-[11px] font-medium text-ink">
              {money(startingPrice)}
            </strong>
          )}
        </div>

        <button
          type="button"
          onClick={() => open("product", p.id)}
          className="flex items-center gap-1 whitespace-nowrap text-[10px] text-muted transition-colors hover:text-mocha"
        >
          <ShoppingBag size={12} strokeWidth={1.5} />
          Select option
        </button>
      </div>
    </article>
  );
}
