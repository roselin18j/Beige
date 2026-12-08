import { useEffect, useMemo, useRef, useState } from "react";
import {
  GripHorizontal,
  Minus,
  Plus,
  Trash2,
  ShoppingBag,
  ArrowRight,
  X,
  Tag,
  Check,
  LoaderCircle,
} from "lucide-react";

import { money, FREE_SHIPPING_THRESHOLD } from "../../data/products.js";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { selectAuthUser, selectIsLogin } from "../../redux/slices/authSlices.jsx";
import { toast } from "sonner";
import {
  cartList,
  createOrder,
  verifyPayment,
} from "../../redux/slices/commonSlice.jsx";
import { useAppContext } from "../../context/AppContext.jsx";
import { commonApi } from "../../api/common.js";

const loadRazorpay = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

const offerBadge = (pricing) =>
  pricing?.discountType === "PERCENTAGE"
    ? `${Number(pricing.offerValue) || 0}% OFF`
    : `₹${Number(pricing?.offerValue) || 0} OFF`;

const roundMoney = (amount) => Math.round((Number(amount) + Number.EPSILON) * 100) / 100;

export default function CartModal() {
  const {
    close: onClose,
    GetBagCount: onBagCountChange,
  } = useAppContext();

  const [cartProducts, setCartProducts] = useState([]);
  const [needAddress, setNeedAddress] = useState(false);
  const [addr, setAddr] = useState({ name: "", mobile: "", address: "" });
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [updatingQuantity, setUpdatingQuantity] = useState(false);
  const [shippingSettings, setShippingSettings] = useState(null);
  const [enteredPincode, setEnteredPincode] = useState("");
  const [creditPaise, setCreditPaise] = useState(0);
  const [useStoreCredit, setUseStoreCredit] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const checkoutInProgress = useRef(false);
  const creditCheckoutId = useRef(null);

  const userData = useSelector(selectAuthUser);
  const isLogin = useSelector(selectIsLogin);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  /* ------------------------------------------------------------------
     Cart lines (null-safe). Prices come from the server `pricing` object.
     Display only: the server must recompute at order creation.
  ------------------------------------------------------------------ */
  const lines = useMemo(() => {
    return (cartProducts || [])
      .filter((item) => item?._id)
      .map((item) => {
        const product = item.productid || {};
        const option = item.variant;
        const pricing = item.pricing || null;
        const parsedQuantity = Number(item.quantity);
        const qty = Number.isFinite(parsedQuantity) && parsedQuantity > 0
          ? Math.max(1, Math.floor(parsedQuantity))
          : 1;

        const basePrice = Number(
          product.sellingPrice || product.discount_price || product.final_price || product.price || 0
        );
        const pricingPrice = Number(pricing?.price);
        const unitOriginal = Number.isFinite(pricingPrice) && pricingPrice >= 0
          ? pricingPrice
          : basePrice;

        // Offer applies only when quantity reaches minItems
        const minItems = Number(pricing?.minItems) || 1;
        const offeredPrice = Number(pricing?.offerPrice);
        const offerActive = pricing?.offer === "yes" &&
          qty >= minItems &&
          Number.isFinite(offeredPrice) &&
          offeredPrice >= 0 &&
          offeredPrice < unitOriginal;
        const unitFinal = offerActive
          ? Math.min(unitOriginal, offeredPrice)
          : unitOriginal;
        const originalTotal = roundMoney(unitOriginal * qty);
        const lineTotal = roundMoney(unitFinal * qty);

        return {
          key: item._id,
          category: product.category || "",
          product: {
            id: product._id,
            name: product.productname || "Unavailable product",
            image: product.productimages?.[0]?.media || "",
          },
          variant: {
            id: option?.id || item.variantId,
            price: unitFinal, // final unit price
            originalPrice: unitOriginal,
            gstPrice: Number(product.gstPrice || 0),
            size: option?.size || "",
            shade: option?.shade || "",
            discount_price: Number(product.discount_price || 0),
            label: option?.label || "",
            color: option?.color || null,
            stock: option?.stock ?? 0,
          },
          qty,
          available: item.available !== false && Boolean(item.productid),
          offer: offerActive
            ? {
                name: pricing.offerName,
                label: offerBadge(pricing),
                minItems,
                validTo: pricing.offerValidTo,
              }
            : null,
          originalTotal,
          lineTotal,
          lineSavings: roundMoney(Math.max(0, originalTotal - lineTotal)),
        };
      });
  }, [cartProducts]);

  /* ------------------------------------------------------------------
     Fetch cart
  ------------------------------------------------------------------ */
  const GetCart = async () => {
    try {
      const token = localStorage.getItem("token");

      if (!isLogin || !token || !userData?.id) {
        toast.error("Please login");
        navigate("/login");
        return;
      }

      const res = await dispatch(
        cartList({ userid: userData.id, type: "get" })
      ).unwrap();

      setCartProducts(
        (res?.data?.product || []).filter((i) => i?._id)
      );

      const savedCode = res?.data?.promoCode;
      if (savedCode) {
        setCouponCode(savedCode);
        try {
          const quote = await commonApi.applyCoupon({ code: savedCode, pincode: completePincode });
          setAppliedCoupon(quote?.data || null);
        } catch (couponError) {
          setAppliedCoupon(null);
          toast.error(
            couponError?.message ||
              "Your saved coupon is no longer valid. Remove it to continue."
          );
        }
      } else {
        setCouponCode("");
        setAppliedCoupon(null);
      }
    } catch (error) {
      console.log("error", error);
      toast.error(error?.message || "Unable to fetch cart");
    }
  };

  const clearCoupon = async (quiet = false) => {
    if (!appliedCoupon && !couponCode) return;
    try {
      await commonApi.applyCoupon({ code: "" });
      setAppliedCoupon(null);
      setCouponCode("");
    } catch (error) {
      if (!quiet) toast.error(error?.message || "Unable to remove coupon");
    }
  };

  const applyCoupon = async () => {
    const code = couponCode.trim().toUpperCase();
    if (!code) {
      toast.error("Enter a coupon code");
      return;
    }
    setCouponLoading(true);
    try {
      const response = await commonApi.applyCoupon({ code, pincode: completePincode });
      setAppliedCoupon(response?.data || null);
      setCouponCode(response?.data?.coupon?.code || code);
      toast.success(response?.message || "Coupon applied");
    } catch (error) {
      toast.error(error?.message || "This coupon could not be applied");
    } finally {
      setCouponLoading(false);
    }
  };


  useEffect(() => {
    if (isLogin && userData?.id) {
      GetCart();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLogin, userData?.id]);

  /* ------------------------------------------------------------------
     Delete item
  ------------------------------------------------------------------ */
  const handleDelete = async (item) => {
    if (!item?._id) return;

    try {
      const payload = {
        userid: userData.id,
        lineId: item._id,
        type: "delete",
      };

      const res = await dispatch(cartList(payload)).unwrap();

      if (res?.status === true || res?.success === true) {
        await clearCoupon(true);
        setCartProducts((prev) => prev.filter((p) => p._id !== item._id));
        onBagCountChange?.();
        toast.success("Product removed from cart");
      }
    } catch (error) {
      console.log("error", error);
      toast.error(error?.message || "Unable to remove product");
    }
  };

  /* ------------------------------------------------------------------
     Quantity change (lines are re-priced from `pricing` in the memo)
  ------------------------------------------------------------------ */
  const handleQuantity = async (key, nextQty) => {
    const item = cartProducts.find((product) => product._id === key);
    if (!item?._id || updatingQuantity) return;
    setUpdatingQuantity(true);
    try {
      await dispatch(cartList({
        lineId: item._id,
        quantity: nextQty,
        type: "update",
      })).unwrap();
      await GetCart();
    } catch (error) {
      toast.error(error?.message || "Unable to update the quantity.");
    } finally {
      setUpdatingQuantity(false);
    }
  };

  /* ------------------------------------------------------------------
     Delivery address (from userData; form values override if typed)
  ------------------------------------------------------------------ */
  const savedAddress = addr.address || userData?.default_address || userData?.address || userData?.other_address?.[0]?.address || "";
  const pincode = enteredPincode || String(savedAddress).match(/\b[1-9]\d{5}\b/g)?.at(-1) || "";
  const completePincode = /^[1-9]\d{5}$/.test(pincode) ? pincode : "";
  const getDeliveryAddress = () => ({
    name: (
      addr.name ||
      [userData?.username, userData?.lastname].filter(Boolean).join(" ") ||
      userData?.name ||
      ""
    ).trim(),
    mobile: (addr.mobile || userData?.mobile || "").trim(),
    email: userData?.email || "",
    address: String(savedAddress).trim(),
    pincode: completePincode,
  });

  useEffect(() => {
    let active = true;
    commonApi.checkoutSettings(completePincode).then((options) => {
      if (active) setShippingSettings({ ...options, pincode: completePincode });
    }).catch(() => { if (active) setShippingSettings(null); });
    return () => { active = false; };
  }, [completePincode]);

  /* ------------------------------------------------------------------
     Payment
  ------------------------------------------------------------------ */
  useEffect(() => {
    if (!isLogin) return undefined;
    let active = true;
    commonApi.storeCredit().then(({ balancePaise }) => {
      if (active) setCreditPaise(balancePaise || 0);
    }).catch(() => {});
    return () => { active = false; };
  }, [isLogin]);

  const handlePay = async () => {
    if (updatingQuantity || checkoutInProgress.current) return;
    checkoutInProgress.current = true;
    setPlacingOrder(true);
    try {
      if (!isLogin || !userData?.id) {
        toast.error("Please login first");
        navigate("/login");
        return;
      }

      if (!localStorage.getItem("token")) {
        toast.error("Session expired. Please login again.");
        navigate("/login");
        return;
      }

      if (!lines.length) {
        toast.error("Your cart is empty");
        return;
      }

      const deliveryAddress = getDeliveryAddress();

      if (
        !deliveryAddress.name ||
        !deliveryAddress.mobile ||
        !deliveryAddress.address ||
        (shippingSettings?.requiresPincode && !deliveryAddress.pincode)
      ) {
        setNeedAddress(true);
        toast.error("Please enter your delivery details to continue");
        return;
      }

      if (shippingSettings?.pincode === completePincode && shippingSettings?.serviceable === false) {
        setNeedAddress(true);
        toast.error("Delivery is unavailable for this pincode.");
        return;
      }

      if (!useStoreCredit && (!await loadRazorpay() || !window.Razorpay)) {
        toast.error("Unable to load Razorpay checkout");
        return;
      }

      const subtotalNow = lines.reduce((total, l) => total + l.lineTotal, 0);

      if (subtotalNow <= 0) {
        toast.error("Invalid payment amount");
        return;
      }

      if (useStoreCredit) creditCheckoutId.current ||= window.crypto.randomUUID();
      const orderResponse = await dispatch(createOrder({
        deliveryAddress,
        ...(useStoreCredit ? { paymentMethod: "STORE_CREDIT", checkoutId: creditCheckoutId.current } : {}),
      })).unwrap();

      if (orderResponse?.success && orderResponse.data?.paidWithStoreCredit) {
        creditCheckoutId.current = null;
        toast.success(orderResponse.message || "Order paid with store credit.");
        await GetCart();
        onBagCountChange?.();
        onClose?.();
        return;
      }

      const rpOrder = orderResponse?.data?.razorpayOrderId
        ? orderResponse.data
        : orderResponse;

      if (!rpOrder?.razorpayOrderId) {
        toast.error(orderResponse?.message || "Unable to create payment order");
        return;
      }

      const checkout = rpOrder.checkout || appliedCoupon || {};
      setAppliedCoupon(checkout.totalAmount ? checkout : null);

      const options = {
        key: rpOrder.razorpayKeyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: rpOrder.amount, // already in paise from backend
        currency: rpOrder.currency,
        name: "Beige",
        description: "Beauty and Skincare Products",
        order_id: rpOrder.razorpayOrderId,
        prefill: {
          name: deliveryAddress.name,
          email: deliveryAddress.email,
          contact: deliveryAddress.mobile,
        },

        handler: async function (response) {
          try {
            const verifyResponse = await dispatch(
              verifyPayment({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              })
            ).unwrap();

            const verifyData = verifyResponse?.data ?? verifyResponse;

            if (verifyResponse?.success || verifyData?.success) {
              toast.success(verifyResponse?.message || "Payment received.");
              await GetCart();
              onBagCountChange?.();
              onClose?.();
            } else {
              toast.error(
                verifyResponse?.message ||
                  verifyData?.message ||
                  "Payment verification failed"
              );
            }
          } catch (error) {
            console.log("Verification Error:", error);
            toast.error(error?.message || "Unable to verify payment");
          }
        },

        modal: {
          ondismiss: () => console.log("Razorpay checkout closed"),
        },

        theme: { color: "#8B5E3C" },
      };

      const razorpay = new window.Razorpay(options);

      razorpay.on("payment.failed", (response) => {
        console.log("Payment Failed:", response.error);
        toast.error(response.error?.description || "Payment failed");
      });

      razorpay.open();
    } catch (error) {
      console.log("Payment Error:", error);
      toast.error(error?.message || "Unable to process payment");
    } finally {
      checkoutInProgress.current = false;
      setPlacingOrder(false);
    }
  };

  /* ------------------------------------------------------------------
     Totals (hooks-free, computed from lines)
  ------------------------------------------------------------------ */
  const subtotal = roundMoney(lines.reduce((sum, line) => sum + line.lineTotal, 0)); // after offers
  const originalSubtotal = roundMoney(lines.reduce((sum, line) => sum + line.originalTotal, 0));
  const offerSavings = roundMoney(Math.max(0, originalSubtotal - subtotal));

  /* ------------------------------------------------------------------
     Empty state
  ------------------------------------------------------------------ */
  if (lines.length === 0) {
    return (
      <div className="text-ink">
        <header className="flex items-center justify-between border-b border-line px-6 py-4 sm:px-7">
          <h2 className="font-serif text-2xl tracking-tight max-[550px]:text-[20px] max-[450px]:text-[18px]">
            Your beauty bag
          </h2>

          <div
            data-drag-handle
            className="flex max-[550px]:hidden cursor-grab touch-none justify-center rounded-full p-2 text-mocha/60 transition hover:bg-[#F2EAE0] active:cursor-grabbing"
          >
            <GripHorizontal size={23} strokeWidth={1.3} />
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 transition hover:bg-[#F2EAE0]"
            aria-label="Close cart"
          >
            <X size={20} strokeWidth={1.5} />
          </button>
        </header>

        <div className="flex flex-col items-center px-6 py-12 text-center sm:px-7">
          <ShoppingBag size={32} strokeWidth={1.5} className="text-ink" />

          <h3 className="mt-4 text-sm text-ink">Your bag is waiting</h3>

          <p className="mt-3 text-sm text-ink/80">
            Find a little something you love.
          </p>

          <button
            type="button"
            onClick={() => {
              onClose?.();
              navigate("/products");
            }}
            className="mt-6 bg-mocha px-6 py-3 text-xs font-medium text-white transition hover:bg-[#59412e]"
          >
            Explore products
          </button>
        </div>
      </div>
    );
  }

  const itemCount = lines.reduce((sum, line) => sum + line.qty, 0);
  const freeShippingThreshold = shippingSettings?.freeShippingThreshold ?? FREE_SHIPPING_THRESHOLD;
  const remaining = Math.max(freeShippingThreshold - subtotal, 0);
  const progress = freeShippingThreshold ? Math.min((subtotal / freeShippingThreshold) * 100, 100) : 100;
  const freeShippingCoupon = appliedCoupon?.coupon?.type === "FREE_SHIPPING";
  const shipping = freeShippingCoupon || remaining === 0 ? 0 : shippingSettings?.Shipping ?? null;
  const displayedTotal = roundMoney(Math.max(0, subtotal + (shipping ?? 0) -
    (freeShippingCoupon ? 0 : appliedCoupon?.discountAmount || 0)));

  const inputCls =
    "w-full rounded-md border border-line px-3 py-2 text-[12px] outline-none focus:border-mocha";

  /* ------------------------------------------------------------------
     Cart with items
  ------------------------------------------------------------------ */
  return (
    <div className="flex max-h-[90vh] flex-col text-ink overflow-y-auto">
      <header className="shrink-0 border-b border-line px-6 pb-4 pt-3 max-[768px]:px-3 max-[768px]:pt-4">
        <div className="mb-2 flex items-start justify-end gap-2">
          <div
            data-drag-handle
            className="flex cursor-grab touch-none justify-center rounded-full p-2 text-mocha/60 transition hover:bg-[#F2EAE0] active:cursor-grabbing"
          >
            <GripHorizontal size={23} strokeWidth={1.3} />
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 transition hover:bg-[#F2EAE0]"
            aria-label="Close cart"
          >
            <X size={21} strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl tracking-tight sm:text-[28px]">
              Your beauty bag
            </h2>

            <p className="mt-1 text-[11px] tracking-wide text-muted">
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </p>
          </div>

          <span className="flex size-8 items-center justify-center rounded-full bg-cream text-mocha">
            <ShoppingBag size={15} strokeWidth={1.5} />
          </span>
        </div>
      </header>

      <div className="min-h-40 flex-1 overflow-y-auto px-6 max-[768px]:px-3 max-[768px]:pt-4">
        <div className="divide-y divide-line">
          {lines.map(
            ({ key, product: p, variant, qty, available, offer, originalTotal, lineTotal, lineSavings }) => (
              <article key={key} className="flex gap-3 py-5 sm:gap-4">
                <div className="relative h-[100px] w-[88px] shrink-0 overflow-hidden rounded-md bg-[#f1e8dc] sm:h-[112px] sm:w-[100px]">
                  <img
                    src={p.image}
                    alt={p.name}
                    className="h-full w-full object-cover"
                  />
                  {offer && (
                    <span className="absolute bottom-1 left-1 bg-rose px-1.5 py-0.5 text-[9px] tracking-wide text-white">
                      {offer.label}
                    </span>
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-serif text-[14px] leading-snug sm:text-[15px]">
                        {p.name}
                      </h3>

                      <div className="shrink-0 text-right">
                        {!available && <p className="mt-2 text-xs text-red-700" role="status">This option is unavailable. Remove it or reduce the quantity.</p>}

                    {offer && (
                          <div className="text-[10px] text-muted line-through">
                            {money(originalTotal)}
                          </div>
                        )}
                        <strong
                          className={`text-[12px] font-medium ${
                            offer ? "text-rose" : ""
                          }`}
                        >
                          {money(lineTotal)}
                        </strong>
                      </div>
                    </div>

                    <div className="mt-1 flex items-center gap-1.5 text-[10px] text-muted">
                      {variant.color && (
                        <span
                          className="size-2.5 rounded-full border border-black/10"
                          style={{ backgroundColor: variant.color }}
                        />
                      )}

                      <span>{variant.label}</span>
                    </div>

                    <p className="mt-1 text-[11px] text-muted">
                      {money(variant.price)} each
                      {offer && (
                        <span className="ml-1 line-through">
                          {money(variant.originalPrice)}
                        </span>
                      )}
                    </p>

                    {offer && (
                      <div className="mt-2 border border-rose/20 bg-rose/5 px-2 py-1 text-[10px] text-ink">
                        <div className="font-medium">{offer.name}</div>
                        <div className="text-muted">
                          You save {money(lineSavings)}
                          {offer.minItems > 1 && ` · Min ${offer.minItems} items`}
                          {offer.validTo &&
                            ` · Ends ${new Date(offer.validTo).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                            })}`}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex h-8 items-center rounded-md border border-line">
                      <button
                        type="button"
                        onClick={() => handleQuantity(key, qty - 1)}
                        disabled={qty <= 1 || updatingQuantity || variant.stock === 0}
                        className="flex h-full w-8 items-center justify-center text-muted hover:bg-cream"
                        aria-label="Decrease quantity"
                      >
                        <Minus size={12} />
                      </button>

                      <span className="min-w-6 text-center text-[11px]">
                        {qty}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleQuantity(key, qty + 1)}
                        disabled={!available || updatingQuantity || qty >= variant.stock}
                        className="flex h-full w-8 items-center justify-center text-muted hover:bg-cream"
                        aria-label="Increase quantity"
                      >
                        <Plus size={12} />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleDelete(cartProducts.find((item) => item._id === key))
                      }
                      className="flex size-8 items-center justify-center rounded-full text-muted hover:bg-[#f4e6df] hover:text-rose"
                      aria-label={`Remove ${p.name}`}
                    >
                      <Trash2 size={14} strokeWidth={1.4} />
                    </button>
                  </div>
                </div>
              </article>
            )
          )}
        </div>
      </div>

      <div className="shrink-0 px-6 mb-4 pt-4 max-[768px]:px-3 max-[768px]:pt-4">
        <div className="rounded-lg bg-[#f1e8dc] px-4 py-3">
          <p className="text-[11px] leading-relaxed text-mocha">
            {remaining === 0
              ? "Lovely! Your order qualifies for free shipping."
              : `Add ${money(remaining)} more for complimentary shipping.`}
          </p>

          <div className="mt-2 h-1 overflow-hidden rounded-full bg-[#dfd0bd]">
            <div
              className="h-full rounded-full bg-mocha transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      <footer className="shrink-0 border-t border-line bg-[#fcfaf6] px-6 pb-5 pt-4 max-[768px]:px-3 max-[768px]:pt-4">
        <div className="mb-4 rounded-lg border border-line bg-white p-3">
          <label
            htmlFor="cart-coupon-code"
            className="mb-2 flex items-center gap-2 text-[12px] font-medium text-ink"
          >
            <Tag size={14} className="text-mocha" /> Coupon code
          </label>
          {appliedCoupon?.coupon ? (
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2 text-xs text-green-700">
                <Check size={15} />
                <span className="truncate">
                  <b>{appliedCoupon.coupon.code}</b> applied · saved{" "}
                  {money(appliedCoupon.discountAmount)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => clearCoupon()}
                disabled={couponLoading}
                className="shrink-0 text-xs text-rose underline"
              >
                Remove
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                id="cart-coupon-code"
                type="text"
                value={couponCode}
                onChange={(event) => setCouponCode(event.target.value.toUpperCase())}
                onKeyDown={(event) =>
                  event.key === "Enter" && (event.preventDefault(), applyCoupon())
                }
                placeholder="Enter code"
                className="min-w-0 flex-1 rounded-md border border-line px-3 py-2 text-[12px] uppercase outline-none focus:border-mocha"
                disabled={couponLoading}
              />
              <button
                type="button"
                onClick={applyCoupon}
                disabled={couponLoading}
                className="inline-flex min-w-20 items-center justify-center gap-1 rounded-md bg-mocha px-3 py-2 text-xs font-medium text-white disabled:opacity-60"
              >
                {couponLoading ? (
                  <LoaderCircle size={14} className="animate-spin" />
                ) : (
                  "Apply"
                )}
              </button>
              {couponCode && (
                <button
                  type="button"
                  onClick={() => clearCoupon()}
                  disabled={couponLoading}
                  className="text-xs text-rose underline"
                >
                  Remove
                </button>
              )}
            </div>
          )}
        </div>

        <div className="space-y-2 text-[12px]">
          <div className="flex items-center justify-between text-muted">
            <span>Subtotal</span>
            <span className="text-ink">
              {money(offerSavings > 0 ? originalSubtotal : subtotal)}
            </span>
          </div>

          {offerSavings > 0 && (
            <div className="flex items-center justify-between text-rose">
              <span>Offer savings</span>
              <span>−{money(offerSavings)}</span>
            </div>
          )}

          <div className="flex items-center justify-between text-muted">
            <span>Shipping</span>
            <span>
              {shippingSettings?.serviceable === false ? "Pincode unavailable" : shipping === null ? "Calculated at checkout" : shipping > 0 ? money(shipping) : "Free"}
            </span>
          </div>

          {appliedCoupon?.discountAmount > 0 && appliedCoupon.coupon?.type !== "FREE_SHIPPING" && (
            <div className="flex items-center justify-between text-green-700">
              <span>Coupon savings</span>
              <span>−{money(appliedCoupon.discountAmount)}</span>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-line pt-3">
            <span className="font-medium text-ink">Total</span>

            <strong className="font-serif text-xl font-medium text-ink">
              {money(displayedTotal)}
            </strong>
          </div>
        </div>

        {(needAddress || shippingSettings?.serviceable === false) && (
          <div className="mt-4 space-y-2">
            <input
              type="text"
              placeholder="Full name"
              value={addr.name}
              onChange={(e) => setAddr({ ...addr, name: e.target.value })}
              className={inputCls}
            />
            <input
              type="tel"
              placeholder="Mobile number"
              value={addr.mobile}
              onChange={(e) => setAddr({ ...addr, mobile: e.target.value })}
              className={inputCls}
            />
            <textarea
              rows={3}
              placeholder="Full delivery address with pincode"
              value={addr.address}
              onChange={(e) => setAddr({ ...addr, address: e.target.value })}
              className={inputCls}
            />
            <label className="block text-sm">Delivery pincode
              <input type="text" inputMode="numeric" autoComplete="postal-code" maxLength={6}
                value={pincode} onChange={(event) => setEnteredPincode(event.target.value.replace(/\D/g, ""))}
                className={inputCls} />
            </label>
          </div>
        )}

        {isLogin && creditPaise > 0 && <div className="mt-4 text-sm">
          <p>Store credit balance {money(creditPaise / 100)}</p>
          <label className="mt-1 flex items-center gap-2">
            <input type="checkbox" checked={useStoreCredit} disabled={placingOrder}
              onChange={(event) => setUseStoreCredit(event.target.checked)} />
            Pay the full total with store credit
          </label>
        </div>}
        <button
          type="button"
          onClick={handlePay}
          disabled={placingOrder || couponLoading || updatingQuantity || lines.some((line) => !line.available)}
          className="mt-4 flex h-12 w-full items-center justify-center gap-2 bg-mocha text-[11px] font-medium tracking-wide text-white transition hover:bg-[#59412e]"
        >
          {placingOrder ? "PLACING ORDER…" : useStoreCredit ? "PAY WITH STORE CREDIT" : "PROCEED TO CHECKOUT"}
          <ArrowRight size={14} />
        </button>

        <button
          type="button"
          onClick={onClose}
          className="mt-3 flex w-full items-center justify-center text-[11px] text-muted underline underline-offset-4 hover:text-mocha"
        >
          Continue shopping
        </button>
      </footer>
    </div>
  );
}
