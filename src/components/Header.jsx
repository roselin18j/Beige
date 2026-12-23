import { useEffect, useState } from "react";
import { UserRound, Heart, ShoppingBag, Menu, X, Sparkles, ScanFace } from "lucide-react";
import { Link } from "react-router-dom";
import { selectIsLogin } from "../redux/slices/authSlices.jsx";
import { useSelector } from "react-redux";
import { useAppContext } from "../context/AppContext.jsx";

function Logo({ className = "" }) {
  return (
    <Link to="/" className={`shrink-0 font-serif leading-none text-mocha ${className}`} aria-label="Beige home">
      Beige
      <span className="mt-1.5 block font-sans text-[10px] font-medium tracking-[0.16em]">YOUR DAILY RITUALS</span>
    </Link>
  );
}

function CountBadge({ count }) {
  if (!count) return null;
  return <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-mocha px-1 text-[11px] font-semibold text-white">{count}</span>;
}

const iconButton = "relative flex size-11 items-center justify-center rounded-full text-ink transition hover:bg-cream";

export default function Header() {
  const { bagCount, wishlist, open, aiAvailability, categories, category, setCategory } = useAppContext();
  const [menuOpen, setMenuOpen] = useState(false);
  const isLogin = useSelector(selectIsLogin);
  const closeMenu = () => setMenuOpen(false);

  // The menu lists only categories that have products.
  const goToCategory = (name) => {
    closeMenu();
    setCategory(name);
    // Wait for the drawer to start closing so the scroll feels smooth.
    setTimeout(() => document.getElementById("shop")?.scrollIntoView({ block: "start" }), 150);
  };

  const openModal = (name) => {
    closeMenu();
    open(name);
  };

  const aiLinks = [
    aiAvailability?.skinEnabled && { modal: "skinTest", label: "Skin & hair test", icon: ScanFace },
    aiAvailability?.lookEnabled && { modal: "tryOn", label: "AI Look Advisor", icon: Sparkles },
  ].filter(Boolean);

  // Lock page scroll while the drawer is open.
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [menuOpen]);

  // Close with Escape, and when the screen grows to desktop size.
  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && setMenuOpen(false);
    const onResize = () => window.innerWidth >= 1280 && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <>
      <p className="bg-mocha px-4 py-2.5 text-center text-[13px] text-white">
        Complimentary shipping on orders ₹1,499+
      </p>

      <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
        <div className="page-shell flex h-[72px] items-center justify-between gap-6 max-sm:h-16">
          <Logo className="text-[30px] max-sm:text-[26px]" />

          <nav aria-label="Shop" className="no-scrollbar hidden min-w-0 items-center gap-0.5 overflow-x-auto xl:flex">
            {categories.map((name) => (
              <button key={name} type="button" onClick={() => goToCategory(name)} aria-current={category === name || undefined}
                className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-2 text-[14px] transition hover:bg-cream ${category === name ? "font-semibold text-mocha" : "text-ink"}`}>
                {name}
              </button>
            ))}
            <Link to="/rewards" className="shrink-0 whitespace-nowrap rounded-full px-2.5 py-2 text-[14px] text-ink transition hover:bg-cream">Offers</Link>
            {aiLinks.map(({ modal, label, icon: Icon }) => (
              <button key={modal} type="button" onClick={() => open(modal)}
                className="ml-1 flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-cream px-3 py-2 text-[14px] font-medium text-mocha transition hover:bg-sand">
                <Icon size={16} strokeWidth={1.7} />{label}
              </button>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1 max-sm:gap-0">
            {isLogin ? (
              <button type="button" onClick={() => open("accountModal")} aria-label="My account" className={iconButton}>
                <UserRound size={21} strokeWidth={1.5} />
              </button>
            ) : (
              <Link to="/login" aria-label="Login / Register" className={iconButton}>
                <UserRound size={21} strokeWidth={1.5} />
              </Link>
            )}
            <button type="button" aria-label={`Wishlist, ${wishlist.length} saved`} onClick={() => open("wishlistModal")} className={iconButton}>
              <Heart size={21} strokeWidth={1.5} /><CountBadge count={wishlist.length} />
            </button>
            <button type="button" aria-label={`Open bag, ${bagCount} items`} onClick={() => open("cart")} className={iconButton}>
              <ShoppingBag size={21} strokeWidth={1.5} /><CountBadge count={bagCount} />
            </button>
            <button type="button" onClick={() => setMenuOpen(true)} aria-label="Open menu" aria-expanded={menuOpen} className={`${iconButton} -mr-2 xl:hidden`}>
              <Menu size={23} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </header>

      {/* Side drawer (below xl) */}
      <div className={`fixed inset-0 z-[60] xl:hidden ${menuOpen ? "visible" : "invisible delay-300"}`} aria-hidden={!menuOpen}>
        <div onClick={closeMenu} className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ${menuOpen ? "opacity-100" : "opacity-0"}`} />
        <aside role="dialog" aria-modal="true" aria-label="Menu"
          className={`absolute inset-y-0 right-0 flex w-[86%] max-w-[340px] flex-col bg-white shadow-2xl transition-transform duration-300 ease-out ${menuOpen ? "translate-x-0" : "translate-x-full"}`}>
          <div className="flex h-16 items-center justify-between border-b border-line px-5">
            <Logo className="text-[26px]" />
            <button type="button" onClick={closeMenu} aria-label="Close menu" className={`${iconButton} -mr-2`}><X size={22} strokeWidth={1.5} /></button>
          </div>
          <nav className="flex-1 overflow-y-auto px-5 py-3">
            {categories.map((name) => (
              <button key={name} type="button" onClick={() => goToCategory(name)}
                className="flex min-h-[52px] w-full items-center border-b border-line text-left text-[16px] text-ink">
                {name}
              </button>
            ))}
            <Link to="/rewards" onClick={closeMenu} className="flex min-h-[52px] items-center text-[16px] text-ink">Offers &amp; rewards</Link>
            <div className="mt-4 space-y-3">
              {aiLinks.map(({ modal, label, icon: Icon }) => (
                <button key={modal} type="button" onClick={() => openModal(modal)}
                  className="flex min-h-[52px] w-full items-center gap-3 rounded-xl bg-cream px-4 text-[15px] font-medium text-mocha">
                  <Icon size={19} strokeWidth={1.6} />{label}
                </button>
              ))}
            </div>
          </nav>
          <div className="border-t border-line p-5">
            {isLogin
              ? <button type="button" onClick={() => openModal("accountModal")} className="btn-primary w-full"><UserRound size={17} />My account</button>
              : <Link to="/login" onClick={closeMenu} className="btn-primary w-full"><UserRound size={17} />Login / Register</Link>}
          </div>
        </aside>
      </div>
    </>
  );
}
