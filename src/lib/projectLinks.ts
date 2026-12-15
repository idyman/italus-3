// Portfolio posts live on both hosts. Switch this back to
// "https://italusportfolio.com" once that domain is renewed.
export const PORTFOLIO_ORIGIN = "https://sulati.tumblr.com";

const PORTFOLIO_HOSTS = new Set([
  "italusportfolio.com",
  "www.italusportfolio.com",
  "sulati.tumblr.com",
  "www.sulati.tumblr.com",
]);

export function normalizeProjectLink(link: unknown): string | undefined {
  if (typeof link !== "string") return undefined;

  const trimmed = link.trim();
  if (
    !trimmed ||
    trimmed === "#" ||
    trimmed === "/" ||
    trimmed.toLowerCase() === "https://example.com" ||
    trimmed.toLowerCase() === "https://project-url.com"
  ) {
    return undefined;
  }

  const repaired = trimmed.replace(/^https?:\/\/\/+/, "/");
  if (repaired.startsWith("/") || /^(mailto:|tel:)/i.test(repaired)) {
    return repaired;
  }

  const withProtocol = /^https?:\/\//i.test(repaired)
    ? repaired
    : repaired.startsWith("//")
      ? `https:${repaired}`
      : `https://${repaired}`;

  try {
    const url = new URL(withProtocol);
    if (PORTFOLIO_HOSTS.has(url.hostname)) {
      return `${PORTFOLIO_ORIGIN}${url.pathname}${url.search}${url.hash}`;
    }
    return `${url.origin}${url.pathname}${url.search}${url.hash}`;
  } catch {
    return undefined;
  }
}
