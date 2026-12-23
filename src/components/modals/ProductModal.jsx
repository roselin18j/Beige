import { useState, useEffect } from "react";
import { money, normalizeProductVariants } from "../../data/products.js";
import { ShoppingBag, X, Minus, Plus, Star } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { selectAuthUser, selectIsLogin } from "../../redux/slices/authSlices.jsx";
import { toast } from "sonner";
import { cartList, getProductPrice } from "../../redux/slices/commonSlice.jsx";
import { useAppContext } from "../../context/AppContext.jsx";
import { commonApi } from "../../api/common.js";
import VariantSwatch from "../VariantSwatch.jsx";
import { sizedImage } from "../../utils/imageUrl.js";

export default function ProductModal({ productId, scanId }) {
  const {
    products,
    GetBagCount: onBagCountChange,
    close: onClose,
    addToCart,
    open,
  } = useAppContext();

  const onAdd = (id, variantId, quantity, variantSnapshot) => {
    const success = addToCart(id, variantId, quantity, variantSnapshot);
    if (success) open("cart");
  };

  const product = products.find((p) => String(p.id) === String(productId));
  const rawProductId = product ? product._id || String(product.id).split("-")[0] : "";

  const [quantity, setQuantity] = useState(1);
  const [selectedId, setSelectedId] = useState(null);
  const [variantData, setVariantData] = useState(null);
  const [variantRetry, setVariantRetry] = useState(0);
  const currentVariants = variantData?.productId === rawProductId ? variantData : null;
  const variants = currentVariants?.variants || product?.variants || [];
  const selectedVariant = variants.find(({ id, stock }) => selectedId === id && stock > 0)
    || variants.find(({ stock }) => stock > 0) || variants.find(({ id }) => selectedId === id) || variants[0];
  const [priceInfo, setPriceInfo] = useState(null); // response.data from getProductPrice
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [reviewCount, setReviewCount] = useState(0);
  const [myReviewStatus, setMyReviewStatus] = useState(null);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const userData = useSelector(selectAuthUser);
  const isLogin = useSelector(selectIsLogin);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  useEffect(() => {
    setSelectedId(null);
    try {
      const savedVariant = sessionStorage.getItem(`beige:selected-variant:${productId}`);
      if (savedVariant) setSelectedId(savedVariant);
    } catch {
      // Storage can be unavailable in private browsing; selection still works in memory.
    }
    setQuantity(1);
    setPriceInfo(null);
  }, [productId]);

  const productType = product?.productType;
  useEffect(() => {
    if (!rawProductId || productType !== "BEAUTY") return undefined;
    let active = true;
    let revision = 0;
    function refreshVariants() {
      const request = ++revision;
      setVariantData((current) => ({
        productId: rawProductId, variants: current?.productId === rawProductId ? current.variants : undefined,
        loading: true,
      }));
      commonApi.productVariants(rawProductId).then(({ product }) => {
        if (active && request === revision) {
          setVariantData({ productId: rawProductId, variants: normalizeProductVariants(product) });
        }
      }).catch((error) => {
        if (active && request === revision) {
          setVariantData((current) => ({ ...current, loading: false, error: error?.message || "Unable to refresh shades." }));
        }
      });
    }
    refreshVariants();
    window.addEventListener("focus", refreshVariants);
    return () => {
      active = false;
      window.removeEventListener("focus", refreshVariants);
    };
  }, [productType, rawProductId, variantRetry]);

  const variantId = selectedVariant?.id;
  const checkingVariants = productType === "BEAUTY" && (!currentVariants || currentVariants.loading);

  useEffect(() => {
    if (!productId || variantId === undefined) return undefined;
    let cancelled = false;

    dispatch(getProductPrice({ productId: rawProductId, variantid: variantId, quantity }))
      .unwrap()
      .then((res) => {
        if (!cancelled) setPriceInfo(res?.data || null);
      })
      .catch((error) => {
        if (!cancelled) {
          setPriceInfo(null); // fall back to the variant price
          console.error("Product price error:", error);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [dispatch, productId, rawProductId, quantity, variantId, currentVariants?.variants]);

  useEffect(() => {
    const id = product?._id || product?.id;
    if (!id) return undefined;
    let cancelled = false;
    setReviewLoading(true);
    commonApi
      .productReviews(id)
      .then((response) => {
        if (cancelled) return;
        const data = response?.data || {};
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        setAverageRating(Number(data.averageRating) || 0);
        setReviewCount(Number(data.count) || 0);
        setMyReviewStatus(data.myReviewStatus || null);
      })
      .catch((error) => {
        if (!cancelled) console.error("Product review load error:", error);
      })
      .finally(() => {
        if (!cancelled) setReviewLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [product?._id, product?.id]);

  if (!product || !selectedVariant) return null;

  // Use the server price only if it matches this product and quantity
  const serverPrice =
    priceInfo &&
      String(priceInfo.productId) === String(rawProductId) &&
      priceInfo.variantId === selectedVariant.id && Number(priceInfo.quantity) === quantity
      ? priceInfo
      : null;

  const hasOffer = serverPrice?.offer === "yes";
  const unitPrice = serverPrice ? serverPrice.offerPrice : selectedVariant.price;
  const lineTotal = serverPrice
    ? serverPrice.lineTotal
    : selectedVariant.price * quantity;
  const offerBadge =
    serverPrice?.discountType === "PERCENTAGE"
      ? `${serverPrice.offerValue}% OFF`
      : `₹${serverPrice?.offerValue} OFF`;

  const handleAddToBag = async () => {
    try {
      const token = localStorage.getItem("token");

      if (!isLogin || !token || !userData?.id) {
        toast.error("Please login");
        navigate("/login");
        return;
      }

      if (!selectedVariant?.id) {
        toast.error("Please select a variant");
        return;
      }

      const payload = {
        userid: userData.id,
        productid: rawProductId,
        variantid: selectedVariant.id,
        scanId,
        quantity,
        type: "post",
      };

      await dispatch(cartList(payload)).unwrap();

      onBagCountChange?.();

      onAdd(product.id, selectedVariant.id, quantity, selectedVariant);
    } catch (error) {
      console.log("error", error);
      toast.error(error?.message || "Unable to add product to bag");
    }
  };

  const handleSubmitReview = async (event) => {
    event.preventDefault();
    if (!isLogin || !localStorage.getItem("token") || !userData?.id) {
      toast.error("Please log in to write a review");
      navigate("/login");
      return;
    }
    const text = reviewText.trim();
    if (!text) {
      toast.error("Write a few words about this product");
      return;
    }
    setReviewSubmitting(true);
    try {
      const response = await commonApi.submitProductReview(
        product._id || product.id,
        {
          rating: reviewRating,
          reviewText: text,
        }
      );
      setMyReviewStatus(response?.data?.status || "PENDING");
      setReviewText("");
      toast.success(response?.message || "Review submitted for approval");
    } catch (error) {
      toast.error(error?.message || "Unable to submit your review");
    } finally {
      setReviewSubmitting(false);
    }
  };

  return (
    <div className="relative flex max-h-[90vh] w-full flex-col overflow-hidden">
      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 z-10 flex size-11 items-center justify-center rounded-full bg-white shadow-sm"
        aria-label="Close product details"
      >
        <X size={20} />
      </button>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="flex flex-col lg:flex-row lg:items-stretch">
          <div className="relative aspect-square w-full shrink-0 bg-[#f4ede3] max-lg:max-h-[46vh] lg:aspect-auto lg:min-h-[540px] lg:w-1/2">
            <img
              src={sizedImage(product.image, 1000)}
              alt={product.name}
              className="absolute inset-0 h-full w-full object-contain lg:object-cover"
            />
          </div>

          <div className="flex flex-col justify-center p-6 sm:p-8 lg:w-1/2">
            <p className="eyebrow mb-3">
              {product.tag || product.category}
            </p>

            <h2 className="font-serif text-2xl leading-tight text-ink sm:text-3xl">
              {product.name}
            </h2>

            <div className="mt-6">
              <p className="mb-3 text-xs text-muted">Select size / shade</p>

              <div className="flex flex-wrap gap-2">
                {variants.map((variant) => (
                  <button
                    key={variant.id}
                    type="button"
                    disabled={variant.stock <= 0}
                    aria-pressed={selectedVariant.id === variant.id}
                    onClick={() => {
                      setSelectedId(variant.id);
                      try {
                        sessionStorage.setItem(`beige:selected-variant:${productId}`, variant.id);
                      } catch {
                        // Keep the selection for this view even when storage is unavailable.
                      }
                      setQuantity(1);
                    }}
                    className={`flex min-h-11 items-center gap-2 rounded-xl border px-4 text-[14px] transition ${selectedVariant.id === variant.id
                        ? "border-mocha bg-mocha text-white"
                        : "border-line text-ink hover:border-mocha"
                      } ${variant.stock <= 0 ? "cursor-not-allowed opacity-40" : ""}`}
                  >
                    {(variant.color || variant.swatchUrl) && <VariantSwatch color={variant.color} image={variant.swatchUrl} className="size-5" />}
                    {variant.label}{variant.shadeCode && ` · ${variant.shadeCode}`}
                  </button>
                ))}
              </div>
              {selectedVariant.shadeCode && selectedVariant.color && <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
                <VariantSwatch color={selectedVariant.color} />
                {selectedVariant.color}
              </p>}
              {(selectedVariant.sku || Number.isFinite(Number(selectedVariant.stock))) && <p className="mt-2 text-xs text-muted">
                {selectedVariant.sku && <span>SKU: {selectedVariant.sku}</span>}
                {selectedVariant.sku && " · "}
                {selectedVariant.stock > 0 ? `${selectedVariant.stock} available` : "Out of stock"}
              </p>}
              {checkingVariants && <p className="mt-2 text-xs text-muted" role="status">Checking shades…</p>}
              {currentVariants?.error && <p className="mt-2 text-xs" role="alert">
                {currentVariants.error}{" "}
                <button type="button" className="underline" onClick={() => setVariantRetry((attempt) => attempt + 1)}>Retry</button>
              </p>}
            </div>

            {/* Price: offer price from the server when an offer applies */}
            <div className="mt-5">
              {hasOffer ? (
                <>
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="text-[26px] font-semibold text-[#9c4f3c]">
                      {money(unitPrice)}
                    </p>
                    <span className="text-base text-muted line-through">
                      {money(serverPrice.price)}
                    </span>
                    <span className="rounded-full bg-[#9c4f3c] px-2.5 py-1 text-xs font-semibold text-white">
                      {offerBadge}
                    </span>
                  </div>

                  <div className="mt-3 rounded-xl bg-rose/10 px-3.5 py-2.5 text-xs text-ink">
                    <div className="font-medium">{serverPrice.offerName}</div>
                    <div className="text-muted">
                      You save {money(serverPrice.totalDiscount)}
                      {serverPrice.minItems > 1 &&
                        ` · Min ${serverPrice.minItems} items`}
                      {serverPrice.offerValidTo &&
                        ` · Ends ${new Date(
                          serverPrice.offerValidTo
                        ).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}`}
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-[26px] font-semibold text-ink">{money(unitPrice)}</p>
              )}
            </div>

            <div className="my-5 h-px bg-line" />

            {product.description && <p className="text-[15px] leading-relaxed text-muted">{product.description}</p>}
            {product.howToUse && (
              <details className="mt-3 text-sm text-muted">
                <summary className="cursor-pointer font-medium text-ink">How to use</summary>
                <p className="mt-2 leading-6">{product.howToUse}</p>
              </details>
            )}
            {product.ingredientList.length > 0 && (
              <details className="mt-3 text-sm text-muted">
                <summary className="cursor-pointer font-medium text-ink">Ingredients</summary>
                <p className="mt-2 leading-6">{product.ingredientList.join(", ")}</p>
              </details>
            )}

            <div className="mt-6 flex items-center justify-between">
              <span className="text-sm text-ink">Quantity</span>

              <div className="flex items-center gap-4 rounded-full border border-line px-3 py-2">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                >
                  <Minus size={15} />
                </button>

                <span className="min-w-5 text-center text-sm">{quantity}</span>

                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  disabled={quantity >= (serverPrice?.stock ?? selectedVariant.stock)}
                  aria-label="Increase quantity"
                >
                  <Plus size={15} />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleAddToBag}
              disabled={checkingVariants || (serverPrice ? !serverPrice.available : selectedVariant.stock === 0)}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-mocha px-6 py-4 text-sm font-medium text-white transition hover:bg-ink"
            >
              <ShoppingBag size={17} />
              {(serverPrice ? !serverPrice.available : selectedVariant.stock === 0) ? "Out of stock" : `Add ${quantity} to bag · ${money(lineTotal)}`}
            </button>
          </div>
        </div>

        <section
          className="border-t border-line bg-white p-6 sm:p-8"
          aria-labelledby="product-reviews-heading"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-muted">
                Customer feedback
              </p>
              <h3
                id="product-reviews-heading"
                className="mt-1 font-serif text-2xl text-ink"
              >
                Reviews
              </h3>
            </div>
            <div className="flex items-center gap-2 text-sm text-ink">
              <Star size={17} className="fill-[#b88a48] text-[#b88a48]" />
              <strong>{reviewCount ? averageRating.toFixed(1) : "—"}</strong>
              <span className="text-muted">({reviewCount})</span>
            </div>
          </div>

          {reviewLoading ? (
            <p className="mt-5 text-sm text-muted">Loading reviews…</p>
          ) : reviews.length ? (
            <div className="mt-5 divide-y divide-line">
              {reviews.map((review) => (
                <article key={review._id} className="py-4 first:pt-0">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium text-ink">
                      {review.reviewerName || "Customer"}
                    </p>
                    <span className="text-xs text-muted">
                      {review.createdAt &&
                        !Number.isNaN(new Date(review.createdAt).getTime())
                        ? new Date(review.createdAt).toLocaleDateString()
                        : ""}
                    </span>
                  </div>
                  <div
                    className="mt-1 flex gap-0.5"
                    aria-label={`${review.rating} out of 5 stars`}
                  >
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        size={14}
                        className={
                          star <= review.rating
                            ? "fill-[#b88a48] text-[#b88a48]"
                            : "text-line"
                        }
                      />
                    ))}
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted">
                    {review.reviewText}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-5 text-sm text-muted">
              No approved reviews yet. Be the first to share your experience.
            </p>
          )}

          <div className="mt-6 border-t border-line pt-5">
            {myReviewStatus ? (
              <p className="text-sm text-muted">
                {myReviewStatus === "APPROVED"
                  ? "You have already reviewed this product."
                  : myReviewStatus === "REJECTED"
                    ? "Your review was not approved. Contact support if you need help."
                    : "Your review is awaiting approval."}
              </p>
            ) : (
              <form onSubmit={handleSubmitReview}>
                <h4 className="text-sm font-semibold text-ink">
                  Write a review
                </h4>
                <div
                  className="mt-3 flex gap-1"
                  role="group"
                  aria-label="Choose a rating"
                >
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      aria-label={`${star} star${star > 1 ? "s" : ""}`}
                    >
                      <Star
                        size={21}
                        className={
                          star <= reviewRating
                            ? "fill-[#b88a48] text-[#b88a48]"
                            : "text-line"
                        }
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  value={reviewText}
                  onChange={(event) => setReviewText(event.target.value)}
                  maxLength={3000}
                  rows={3}
                  placeholder="How did this product work for you?"
                  className="mt-3 w-full resize-y rounded-xl border border-line px-3.5 py-2.5 text-sm text-ink outline-none focus:border-mocha"
                  required
                />
                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="text-xs text-muted">
                    Reviews are published after approval.
                  </span>
                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className="rounded-full bg-mocha px-5 py-2 text-sm text-white hover:bg-ink disabled:opacity-50"
                  >
                    {reviewSubmitting ? "Submitting…" : "Submit review"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
