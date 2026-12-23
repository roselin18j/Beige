import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { cmsApi } from "../api/cms";
import CmsPublicHeader from "../components/CmsPublicHeader";
import Footer from "../components/Footer";

export default function CmsBlogsPage() {
  const { slug } = useParams();
  const [blogs, setBlogs] = useState([]);
  const [blog, setBlog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    const request = slug ? cmsApi.blog(slug).then((result) => ({ blog: result?.blog })) : cmsApi.blogs().then((result) => ({ blogs: result?.blogs || [] }));
    request.then((result) => {
      if (!mounted) return;
      setBlog(result.blog || null);
      setBlogs(result.blogs || []);
      setError(false);
    }).catch(() => { if (mounted) setError(true); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [slug]);
  useEffect(() => { if (blog?.seoTitle || blog?.title) document.title = blog.seoTitle || blog.title; }, [blog]);
  return <><CmsPublicHeader /><main className="min-h-[60vh] bg-[#fffdfa] py-12"><div className="page-shell">
    <Link to="/" className="text-xs text-mocha">← Back to Beige</Link>
    {loading ? <p className="py-16 text-center text-muted">Loading articles…</p> : error ? <p className="py-16 text-center text-muted">Unable to load content.</p> : slug ? !blog ? <h1 className="py-16 text-center font-serif text-3xl text-ink">Article not found</h1> : <article className="mx-auto mt-8 max-w-4xl">
      <Link to="/blogs" className="text-xs text-mocha">← All articles</Link>
      {blog.coverImage && <img src={blog.coverImage} alt="" className="mt-5 max-h-[520px] w-full object-cover" />}
      <p className="mt-6 text-xs uppercase tracking-[0.18em] text-mocha">{blog.author || "Beige Journal"}</p>
      <h1 className="mt-2 font-serif text-4xl leading-tight text-ink">{blog.title}</h1>
      {blog.excerpt && <p className="mt-4 text-lg leading-7 text-[#746960]">{blog.excerpt}</p>}
      <div className="mt-8 whitespace-pre-wrap text-sm leading-7 text-[#5b5149]">{blog.content}</div>
    </article> : <section className="mt-8">
      <p className="text-xs uppercase tracking-[0.18em] text-mocha">THE BEIGE JOURNAL</p><h1 className="mt-2 font-serif text-4xl text-ink">Beauty, thoughtfully considered</h1>
      {blogs.length ? <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{blogs.map((item) => <Link key={item._id} to={`/blogs/${item.slug}`} className="overflow-hidden rounded-2xl border border-line bg-white">
        {item.coverImage && <img src={item.coverImage} alt="" className="h-52 w-full object-cover" />}
        <div className="p-5"><h2 className="font-serif text-2xl text-ink">{item.title}</h2><p className="mt-2 line-clamp-3 text-sm leading-6 text-[#746960]">{item.excerpt || item.content}</p><span className="mt-4 inline-block text-xs text-mocha">Read article →</span></div>
      </Link>)}</div> : <p className="py-16 text-center text-muted">No published articles yet.</p>}
    </section>}
  </div></main><Footer /></>;
}
