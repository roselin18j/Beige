import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { cmsApi } from "../api/cms";
import { useOptionalAppContext } from "../context/AppContext.jsx";

export default function Footer() {
  const store = useOptionalAppContext();
  const [pages, setPages] = useState([]);
  useEffect(() => {
    let mounted = true;
    cmsApi.pages().then((result) => { if (mounted) setPages(result?.pages || []); }).catch(() => {});
    return () => { mounted = false; };
  }, []);
  const shop = (name) => {
    store.setCategory(name);
    document.getElementById("shop")?.scrollIntoView({ block: "start" });
  };
  const linkClass = "text-left text-[15px] text-[#e7d9ca] hover:text-white hover:underline";
  return (
    <footer className="bg-[#3b2d22] text-white">
      <div className="page-shell grid gap-10 py-14 max-sm:py-10 md:grid-cols-[1.5fr_1fr_2fr]">
        <div>
          <p className="font-serif text-[34px] leading-none">Beige</p>
          <p className="mt-4 max-w-[26em] text-[15px] leading-relaxed text-[#e7d9ca]">Skin. Body. Hair. Your everyday care.</p>
        </div>
        <nav aria-label="Shop categories" className="flex flex-col items-start gap-3">
          <h2 className="text-[15px] font-semibold">Shop</h2>
          {!store && <Link to="/" className={linkClass}>All products</Link>}
          {store?.categories.map((name) => <button key={name} type="button" onClick={() => shop(name)} className={linkClass}>{name}</button>)}
          <Link to="/rewards" className={linkClass}>Offers &amp; rewards</Link>
        </nav>
        <nav aria-label="Information pages" className="grid grid-cols-2 content-start justify-items-start gap-x-8 gap-y-3">
          <h2 className="col-span-2 text-[15px] font-semibold">Information</h2>
          {pages.map((page) => <Link key={page._id || page.slug} to={`/pages/${page.slug}`} className={linkClass}>{page.title}</Link>)}
          <Link to="/blogs" className={linkClass}>Journal</Link>
        </nav>
      </div>
      <div className="border-t border-white/15">
        <p className="page-shell flex flex-wrap justify-between gap-3 py-5 text-[13px] text-[#e7d9ca]">
          <span>© {new Date().getFullYear()} Beige</span><span>Payments powered by Razorpay</span>
        </p>
      </div>
    </footer>
  );
}
