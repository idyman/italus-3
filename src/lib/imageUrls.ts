function isTumblrMediaUrl(url: string) {
  return /(^https?:)?\/\/\d+\.media\.tumblr\.com\//i.test(url);
}

export function getDisplayImageUrl(url: string | undefined) {
  if (!url) return url;

  if (isTumblrMediaUrl(url)) {
    return url.replace(/\.gifv($|\?)/i, ".gif$1");
  }

  return url;
}

export function getResponsiveImageProps(url: string | undefined) {
  const displayUrl = getDisplayImageUrl(url);

  if (!displayUrl || !isTumblrMediaUrl(displayUrl)) {
    return { src: displayUrl };
  }

  const small = displayUrl.replace(/\/s1280x1920\//i, "/s540x810/");
  const medium = displayUrl.replace(/\/s1280x1920\//i, "/s1280x1920/");

  return {
    src: medium,
    srcSet: small !== medium ? `${small} 540w, ${medium} 1280w` : undefined,
    sizes: "(max-width: 768px) 100vw, 1280px",
  };
}
