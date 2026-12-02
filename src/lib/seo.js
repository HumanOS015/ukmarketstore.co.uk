// Per-page SEO tags: title, description, canonical, social cards and structured
// data. Returns a cleanup function that restores whatever the page had before, so
// moving between pages never leaves a previous listing's tags behind.
export const SITE_URL = "https://ukmarketstore.co.uk";

function setMeta(attr, key, content, restores) {
  if (!content) return;
  const existing = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (existing) {
    const previous = existing.getAttribute("content");
    existing.setAttribute("content", content);
    restores.push(() => {
      if (previous === null) existing.removeAttribute("content");
      else existing.setAttribute("content", previous);
    });
    return;
  }
  const el = document.createElement("meta");
  el.setAttribute(attr, key);
  el.setAttribute("content", content);
  document.head.appendChild(el);
  restores.push(() => el.remove());
}

function setLink(rel, href, restores) {
  if (!href) return;
  const existing = document.head.querySelector(`link[rel="${rel}"]`);
  if (existing) {
    const previous = existing.getAttribute("href");
    existing.setAttribute("href", href);
    restores.push(() => existing.setAttribute("href", previous));
    return;
  }
  const el = document.createElement("link");
  el.rel = rel;
  el.href = href;
  document.head.appendChild(el);
  restores.push(() => el.remove());
}

export function applyPageSeo({ title, description, canonicalUrl, imageUrl, jsonLd }) {
  const restores = [];
  const previousTitle = document.title;

  if (title) {
    document.title = title;
    restores.push(() => { document.title = previousTitle; });
  }

  setMeta("name", "description", description, restores);
  setMeta("property", "og:title", title, restores);
  setMeta("property", "og:description", description, restores);
  setMeta("property", "og:type", jsonLd ? "product" : "website", restores);
  setMeta("property", "og:url", canonicalUrl, restores);
  setMeta("property", "og:image", imageUrl, restores);
  setMeta("name", "twitter:card", imageUrl ? "summary_large_image" : "summary", restores);
  setMeta("name", "twitter:title", title, restores);
  setMeta("name", "twitter:description", description, restores);
  setMeta("name", "twitter:image", imageUrl, restores);
  setLink("canonical", canonicalUrl, restores);

  if (jsonLd) {
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.text = JSON.stringify(jsonLd);
    document.head.appendChild(script);
    restores.push(() => script.remove());
  }

  return () => restores.reverse().forEach((restore) => restore());
}

// Tells crawlers a missing page is a real 404 rather than a soft one.
export function markNotFound() {
  const meta = document.createElement("meta");
  meta.name = "prerender-status-code";
  meta.content = "404";
  document.head.appendChild(meta);
  return () => meta.remove();
}