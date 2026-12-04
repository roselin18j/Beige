import { Link } from "react-router-dom";

export default function CmsPublicHeader() {
  return <>
    <div className="bg-mocha px-3 py-2 text-center text-xs tracking-wide text-white">A little beauty, delivered.</div>
    <header className="flex items-center justify-between border-b border-line bg-white px-5 py-4 sm:px-[7%]">
      <Link to="/" className="font-serif text-3xl font-light tracking-wide text-mocha">Beige<span className="mt-1 block text-center font-sans text-[9px] tracking-[2px]">YOUR DAILY RITUALS</span></Link>
      <Link to="/blogs" className="text-sm text-ink hover:text-mocha">Journal</Link>
    </header>
  </>;
}
