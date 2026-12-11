export default function VariantSwatch({ color, image, title, className = "size-3" }) {
  return (
    <span title={title} aria-hidden={title ? undefined : true} role={title ? "img" : undefined}
      aria-label={title} className={`inline-block shrink-0 overflow-hidden rounded-full border border-black/10 ${className}`}
      style={{ backgroundColor: color || "#fff" }}>
      {image && <img key={image} src={image} alt="" loading="lazy" className="h-full w-full object-cover"
        onError={(event) => { event.currentTarget.hidden = true; }} />}
    </span>
  );
}
