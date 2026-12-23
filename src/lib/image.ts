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

  // Next.js 16 default localPatterns disallow query strings on relative paths,
  // and /_next/image blocks SVGs unless dangerouslyAllowSVG is enabled.
  if (url.startsWith("/")) {
    return (
      !url.startsWith("//") &&
      !url.includes("?") &&
      !url.toLowerCase().endsWith(".svg")
    );
  }

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" || parsed.port !== "") return false;
    if (parsed.pathname.toLowerCase().endsWith(".svg")) return false;

    const host = parsed.hostname.toLowerCase();
    if (host === "kthais.com" || host.endsWith(".kthais.com")) {
      const path = parsed.pathname.toLowerCase();
      // Extensionless logo endpoints accept SVG uploads, which /_next/image
      // rejects by Content-Type when dangerouslyAllowSVG is disabled.
      if (
        path === "/api/v1/company/logo" ||
        (path.startsWith("/api/v1/sponsors/") && path.endsWith("/logo"))
      ) {
        return false;
      }
      return path.startsWith("/api/v1/");
    }

    return ALLOWED_REMOTE_HOSTS.has(host);
  } catch {
    return false;
  }
}

/**
 * Returns a Next.js /_next/image URL for small <img> elements (such as Radix
 * AvatarImage) when the source is allowlisted, or the original URL otherwise.
 */
export function getOptimizedImageSrc(
  url: string | null | undefined,
  width: 64 | 96 | 128 = 96,
  quality: 75 | 90 = 75,
): string {
  if (!url) return "";
  if (!isOptimizableImageUrl(url)) return url;
  return `/_next/image?url=${encodeURIComponent(url)}&w=${width}&q=${quality}`;
}
