// Date formats and image sizes shared by the sponsor details card and the
// main partner's page.

export function formatEventDate(iso: string, withTime: boolean) {
  return new Date(iso).toLocaleString("en-GB", {
    ...(withTime ? { weekday: "short", hour: "2-digit", minute: "2-digit" } : {}),
    day: "numeric",
    month: "short",
    year: "numeric",
  } as Intl.DateTimeFormatOptions);
}

export function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

// How wide a slide's image is at each screen size, for the browser's image choice.
export const MEDIA_SIZES = "(min-width: 1024px) 560px, (min-width: 640px) 576px, 100vw";
