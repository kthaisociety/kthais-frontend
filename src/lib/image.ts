// Keep in sync with images.remotePatterns in next.config.ts.
const ALLOWED_REMOTE_HOSTS = new Set([
  "lh3.googleusercontent.com",
  "images.lumacdn.com",
  "images.0xw.app",
]);

/**
 * Returns true when `url` is safe to pass through Next.js Image Optimization
 * without hitting an unconfigured-host or local-query error. Falls back to
 * `false` for localhost, data/blob previews, or unallowlisted runtime origins.
 */
export function isOptimizableImageUrl(url: string | null | undefined): boolean {
  if (!url) return false;

  // Next.js 16 default localPatterns disallow query strings on relative paths.
  if (url.startsWith("/")) {
    return !url.startsWith("//") && !url.includes("?");
  }

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" || parsed.port !== "") return false;

    const host = parsed.hostname.toLowerCase();
    if (host === "kthais.com" || host.endsWith(".kthais.com")) {
      return parsed.pathname.startsWith("/api/v1/");
    }

    return ALLOWED_REMOTE_HOSTS.has(host);
  } catch {
    return false;
  }
}
