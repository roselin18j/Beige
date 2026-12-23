import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { cmsApi } from "../api/cms";
import CmsPublicHeader from "../components/CmsPublicHeader";
import Footer from "../components/Footer";

export default function CmsContentPage() {
  const { slug } = useParams();
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    cmsApi.page(slug).then((result) => {
      if (mounted) { setPage(result?.page || null); setError(false); }
    }).catch(() => { if (mounted) setError(true); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [slug]);
  useEffect(() => { if (page?.seoTitle || page?.title) document.title = page.seoTitle || page.title; }, [page]);
  return <><CmsPublicHeader /><main className="min-h-[60vh] bg-[#fffdfa] py-14"><div className="page-shell">
    <Link to="/" className="text-xs text-mocha">← Back to Beige</Link>
    {loading ? <p className="py-16 text-center text-muted">Loading page…</p> : error || !page ? <div className="py-16 text-center"><h1 className="font-serif text-3xl text-ink">Page not found</h1><p className="mt-3 text-sm text-muted">This page may have been unpublished.</p></div> : <article className="mx-auto mt-8 max-w-4xl">
      <p className="text-xs uppercase tracking-[0.18em] text-mocha">{String(page.pageType || "").replaceAll("_", " ")}</p>
      <h1 className="mt-2 font-serif text-4xl text-ink">{page.title}</h1>
      <div className="mt-8 whitespace-pre-wrap text-sm leading-7 text-[#5b5149]">{page.content}</div>
    </article>}
  </div></main><Footer /></>;
}
