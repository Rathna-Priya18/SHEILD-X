const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "");

/** Turn stored media_url into a browser-loadable URL */
export function resolveMediaUrl(url) {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("blob:")) {
    // Rewrite fake backup URLs to local API if they match old pattern
    if (url.includes("evidence-backup.sheild.app")) return null;
    return url;
  }
  return `${API_BASE}${url.startsWith("/") ? url : `/${url}`}`;
}

export function getApiBase() {
  return API_BASE;
}
