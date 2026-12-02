import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Copy, Gift, LoaderCircle, Share2, Sparkles, TicketPercent } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useSelector } from "react-redux";
import { selectIsLogin } from "../redux/slices/authSlices.jsx";
import { commonApi } from "../api/common.js";
import Footer from "../components/Footer.jsx";

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;
const date = (value) => value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";

function couponBenefit(coupon) {
  if (coupon.type === "PERCENTAGE") return `${coupon.value}% off${coupon.maxDiscount ? ` up to ${money(coupon.maxDiscount)}` : ""}`;
  if (coupon.type === "FLAT") return `${money(coupon.value)} off`;
  if (coupon.type === "FREE_SHIPPING") return "Free shipping";
  if (coupon.type === "BUY_X_GET_Y") return `Buy ${coupon.buyQty}, get ${coupon.getQty} free`;
  return "Special offer";
}

function offerBenefit(offer) {
  if (offer.offerType === "BUNDLE") return `Bundle for ${money(offer.bundlePrice)}`;
  return offer.discountType === "PERCENTAGE" ? `${offer.value}% off` : `${money(offer.value)} off`;
}

const offerTarget = {
  SKINAI_ROUTINE: "SkinAI routine",
  LOOKAI_KIT: "LookAI kit",
  CATEGORY: "Selected categories",
  PRODUCTS: "Selected products",
  CART: "Your cart",
};

export default function MarketingRewards() {
  const navigate = useNavigate();
  const isLogin = useSelector(selectIsLogin);
  const [loading, setLoading] = useState(true);
  const [rewards, setRewards] = useState({ coupons: [], offers: [] });
  const [referralLoading, setReferralLoading] = useState(false);
  const [referral, setReferral] = useState(null);

  useEffect(() => {
    let active = true;
    commonApi.marketingRewards()
      .then((response) => {
        if (active) setRewards(response?.data || { coupons: [], offers: [] });
      })
      .catch((error) => {
        if (active) toast.error(error?.message || "Could not load current offers");
      })
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!isLogin) {
      setReferral(null);
      return;
    }
    let active = true;
    setReferralLoading(true);
    commonApi.referralSummary()
      .then((response) => active && setReferral(response?.data || null))
      .catch((error) => active && toast.error(error?.message || "Could not load your referral details"))
      .finally(() => active && setReferralLoading(false));
    return () => { active = false; };
  }, [isLogin]);

  const copy = async (value, message = "Copied to clipboard") => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(message);
    } catch {
      toast.error("Clipboard access is unavailable in this browser");
    }
  };

  const referralLink = referral?.referralCode
    ? `${window.location.origin}/register?ref=${encodeURIComponent(referral.referralCode)}`
    : "";

  return (
    <div className="min-h-screen bg-[#faf8f5] text-[#30271f]">
      <header className="flex items-center justify-between border-b border-[#e9e1d6] bg-white px-5 py-4 sm:px-10">
        <Link to="/" className="font-serif text-2xl tracking-wide text-[#6f533b]">Beige</Link>
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-[#6f533b] hover:underline"><ArrowLeft size={16} /> Back to shop</Link>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-8">
        <div className="mb-8">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-[#9a7958]">Beige rewards</p>
          <h1 className="font-serif text-3xl sm:text-4xl">Offers made for your routine</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#786b5c]">Browse current coupon codes, automatic offers and your personal referral rewards.</p>
        </div>

        <section className="mb-10">
          <div className="mb-4 flex items-center gap-2"><TicketPercent size={19} className="text-[#8c6b4f]" /><h2 className="text-xl font-semibold">Coupon codes</h2></div>
          {loading ? <Loading /> : rewards.coupons?.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {rewards.coupons.map((coupon) => (
                <article key={coupon._id} className="rounded-2xl border border-[#e9e1d6] bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3"><span className="rounded-full bg-[#f4ece1] px-3 py-1 text-xs font-semibold text-[#765a3e]">{couponBenefit(coupon)}</span><Sparkles size={18} className="shrink-0 text-[#a8845d]" /></div>
                  <p className="mt-5 text-xs text-[#8a7b69]">Use code</p>
                  <button type="button" onClick={() => copy(coupon.code, "Coupon code copied")} className="mt-1 flex w-full items-center justify-between rounded-lg border border-dashed border-[#cdbba5] bg-[#fcfaf7] px-3 py-2 text-left font-mono text-lg font-bold tracking-wider text-[#514536]">
                    {coupon.code}<Copy size={16} />
                  </button>
                  {coupon.minOrderValue > 0 && <p className="mt-3 text-xs text-[#786b5c]">Minimum order: {money(coupon.minOrderValue)}</p>}
                  <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-[#8a7b69]">
                    {coupon.firstOrderOnly && <span className="rounded bg-[#f7f0e8] px-2 py-1">First order only</span>}
                    {coupon.totalUsageLimit && <span className="rounded bg-[#f7f0e8] px-2 py-1">Limited uses</span>}
                    {coupon.validTo && <span className="rounded bg-[#f7f0e8] px-2 py-1">Ends {date(coupon.validTo)}</span>}
                  </div>
                </article>
              ))}
            </div>
          ) : <Empty text="There are no active coupon codes right now. Check back soon." />}
        </section>

        <section className="mb-10">
          <div className="mb-4 flex items-center gap-2"><Gift size={19} className="text-[#8c6b4f]" /><h2 className="text-xl font-semibold">Automatic offers</h2></div>
          {loading ? <Loading /> : rewards.offers?.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {rewards.offers.map((offer) => (
                <article key={offer._id} className="rounded-2xl border border-[#e9e1d6] bg-white p-5 shadow-sm">
                  <span className="rounded-full bg-[#eaf2e9] px-3 py-1 text-xs font-semibold text-[#55744e]">
                    {offer.offerType === "BUNDLE"
                      ? "LookAI bundle price"
                      : offer.target === "SKINAI_ROUTINE"
                        ? "Automatic SkinAI discount"
                        : "Automatic offer"}
                  </span>
                  <h3 className="mt-4 text-lg font-semibold">{offer.name}</h3>
                  {offer.description && <p className="mt-1 text-sm leading-5 text-[#786b5c]">{offer.description}</p>}
                  <p className="mt-4 font-serif text-2xl text-[#6f533b]">{offerBenefit(offer)}</p>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs text-[#786b5c]">
                    <span className="rounded bg-[#f7f0e8] px-2 py-1">{offerTarget[offer.target] || offer.target}</span>
                    {offer.minItems > 0 && <span className="rounded bg-[#f7f0e8] px-2 py-1">Min. {offer.minItems} items</span>}
                    {(offer.applicableCategories || []).map((category) => (
                      <span key={category._id || category} className="rounded bg-[#f7f0e8] px-2 py-1">
                        {category.name || category.categoryname || "Selected category"}
                      </span>
                    ))}
                    {offer.validTo && <span className="rounded bg-[#f7f0e8] px-2 py-1">Ends {date(offer.validTo)}</span>}
                  </div>
                  {offer.offerType === "BUNDLE" && offer.bundleProducts?.length > 0 && (
                    <p className="mt-3 text-xs text-[#786b5c]">
                      Includes: {offer.bundleProducts.map((product) => product.productname || "Product").join(", ")}
                    </p>
                  )}
                  {offer.target === "PRODUCTS" && offer.applicableProducts?.length > 0 && (
                    <p className="mt-3 text-xs text-[#786b5c]">
                      Selected products: {offer.applicableProducts.map((product) => product.productname || "Product").join(", ")}
                    </p>
                  )}
                  <button type="button" onClick={() => {
                    navigate("/");
                    window.setTimeout(() => document.getElementById("shop")?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
                  }} className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#6f533b] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#59412e]">
                    Shop this offer <ArrowRight size={15} />
                  </button>
                </article>
              ))}
            </div>
          ) : <Empty text="No automatic offers are active right now." />}
        </section>

        <section className="overflow-hidden rounded-3xl bg-[#6f533b] text-white shadow-md">
          <div className="grid gap-6 p-6 sm:p-8 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <div className="mb-3 flex items-center gap-2 text-[#f0dfc8]"><Share2 size={18} /><span className="text-xs font-semibold uppercase tracking-[0.18em]">Share the Beige ritual</span></div>
              <h2 className="font-serif text-2xl sm:text-3xl">Invite a friend. Earn rewards.</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-white/75">Share your personal link with a friend. Referral rewards are recorded when they create an account using your code.</p>
              {referral?.enabled && <p className="mt-3 text-xs text-white/70">Your reward: {referral.referrerRewardType === "PERCENTAGE" ? `${referral.referrerRewardValue}%` : money(referral.referrerRewardValue)} · Friend reward: {referral.refereeRewardType === "PERCENTAGE" ? `${referral.refereeRewardValue}%` : money(referral.refereeRewardValue)}</p>}
            </div>
            <div className="min-w-56 rounded-2xl bg-white/10 p-4">
              {!isLogin ? <div><p className="mb-3 text-sm text-white/80">Sign in to get your personal referral code.</p><Link to="/login" className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#6f533b]">Sign in <ArrowRight size={15} /></Link></div>
                : referralLoading ? <div className="flex items-center gap-2 text-sm"><LoaderCircle className="animate-spin" size={16} /> Loading your code</div>
                  : !referral?.enabled ? <p className="text-sm text-white/80">The referral program is not active at the moment.</p>
                    : <>
                      <p className="text-xs text-white/70">Your referral code</p>
                      <button type="button" onClick={() => copy(referral.referralCode, "Referral code copied")} className="mt-2 flex w-full items-center justify-between rounded-xl bg-white px-3 py-2.5 font-mono font-bold tracking-wider text-[#514536]">{referral.referralCode}<Copy size={16} /></button>
                      <div className="mt-3 grid grid-cols-2 gap-2 text-center text-xs">
                        <div className="rounded-xl bg-black/10 p-2"><strong className="block text-lg">{referral.totalReferrals || 0}</strong>Friends joined</div>
                        <div className="rounded-xl bg-black/10 p-2"><strong className="block text-lg">{referral.rewardedReferrals || 0}</strong>Rewards earned</div>
                      </div>
                      <button type="button" onClick={() => copy(referralLink, "Referral link copied")} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/40 px-4 py-2 text-sm hover:bg-white/10"><Share2 size={15} /> Copy invite link</button>
                    </>}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

function Loading() {
  return <div className="flex items-center gap-2 rounded-xl bg-white p-6 text-sm text-[#786b5c]"><LoaderCircle size={17} className="animate-spin" /> Loading offers…</div>;
}

function Empty({ text }) {
  return <div className="rounded-2xl border border-dashed border-[#d9cbb9] bg-white/70 p-6 text-sm text-[#786b5c]">{text}</div>;
}
