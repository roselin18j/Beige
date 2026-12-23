// Asks the image host for a size that fits the space. Other hosts keep their original address.
export function sizedImage(url, width) {
  if (typeof url !== "string" || !url) return url;
  if (/^https?:\/\/res\.cloudinary\.com\//.test(url)) {
    return url.replace(/\/image\/upload\/(?=v\d+\/)/, `/image/upload/f_auto,q_auto,c_limit,w_${width}/`);
  }
  if (/^https:\/\/images\.unsplash\.com\//.test(url)) {
    const sized = new URL(url);
    sized.searchParams.set("w", width);
    sized.searchParams.set("auto", "format");
    sized.searchParams.set("q", "75");
    return sized.toString();
  }
  return url;
}

export const imageSet = (url, widths) => {
  const sources = widths.map((width) => `${sizedImage(url, width)} ${width}w`);
  return sizedImage(url, widths[0]) === url ? undefined : sources.join(", ");
};
