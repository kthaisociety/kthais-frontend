"use client";

import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { sponsorLogoUrl, type Sponsor } from "@/hooks/sponsors";

const cardFocus =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

function LogoBox({
  sponsor,
  sizes,
  className,
  padding,
}: {
  sponsor: Sponsor;
  sizes: string;
  className?: string;
  padding: string;
}) {
  return (
    <div className={cn("relative aspect-[3/2] w-full rounded-xl border bg-white", className)}>
      <Image
        src={sponsorLogoUrl(sponsor)}
        alt=""
        fill
        sizes={sizes}
        className={cn("object-contain", padding)}
        unoptimized
      />
    </div>
  );
}

/** The main partner's own page (src/app/partners/main-partner). */
const MAIN_PARTNER_PATH = "/partners/main-partner";

/** Whether a card's logo sits in a light grey box or straight on the card. */
export type SponsorLogoBackground = "grey" | "none";

// Without the box the logo area is shorter (2:1, not 3:2), since there's no frame to fill.
const LOGO_BACKGROUND: Record<SponsorLogoBackground, string> = {
  grey: "border-0 bg-neutral-50",
  none: "aspect-[2/1] border-0 bg-transparent",
};

/**
 * How a card marks new activity:
 * - mark: "(!)", in the serif of the header's "(Our)"
 * - count: the number of new things, e.g. "(2)"
 * - dot: a small brand-blue dot
 */
export type NewActivityBadgeStyle = "mark" | "count" | "dot";

/** Marks a card whose sponsor has an upcoming event or an open job. Screen readers get cardLabel instead. */
function NewActivityBadge({ sponsor, badgeStyle }: { sponsor: Sponsor; badgeStyle: NewActivityBadgeStyle }) {
  if (badgeStyle === "dot") {
    return (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-4 top-4 z-10 h-3 w-3 rounded-full bg-primary ring-4 ring-primary/15 md:right-5 md:top-5"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute right-3 top-2 z-10 font-times text-2xl leading-none text-primary tabular-nums md:right-4 md:top-3"
    >
      ({badgeStyle === "count" ? sponsor.newActivityCount : "!"})
    </span>
  );
}

/** The card's accessible name, with the new activity count if any. */
function cardLabel(sponsor: Sponsor) {
  if (!sponsor.newActivity) return `More about ${sponsor.name}`;
  return `More about ${sponsor.name} (${sponsor.newActivityCount} new)`;
}

/** The main partner: one wide card linking to its own page. */
export function MainPartnerCard({
  sponsor,
  badgeStyle = "mark",
  logoBackground = "grey",
}: {
  sponsor: Sponsor;
  badgeStyle?: NewActivityBadgeStyle;
  logoBackground?: SponsorLogoBackground;
}) {
  return (
    <Link
      href={MAIN_PARTNER_PATH}
      aria-label={cardLabel(sponsor)}
      className={cn(
        "group relative grid w-full cursor-pointer items-center gap-6 rounded-3xl border bg-white p-4 text-left transition-shadow hover:shadow-lg md:grid-cols-2 md:gap-12 md:p-6",
        cardFocus,
      )}
    >
      {sponsor.newActivity && <NewActivityBadge sponsor={sponsor} badgeStyle={badgeStyle} />}
      <LogoBox
        sponsor={sponsor}
        sizes="(min-width: 768px) 50vw, 100vw"
        padding="p-10 md:p-14"
        className={LOGO_BACKGROUND[logoBackground]}
      />
      <div className="pb-2 md:pb-0 md:pr-6">
        <h3 className="font-arial text-3xl font-bold tracking-tight text-secondary-black md:text-4xl">
          {sponsor.name}
        </h3>
        {sponsor.description && (
          <p className="mt-4 line-clamp-6 whitespace-pre-line font-serif text-lg leading-relaxed text-secondary-black/70">
            {sponsor.description}
          </p>
        )}
        <span className="mt-6 inline-block font-arial text-sm font-medium text-primary underline-offset-4 group-hover:underline">
          Read more
        </span>
      </div>
    </Link>
  );
}

/** A partner (larger) or sponsor card: logo, name and the start of the description. Opens the details card. */
export function SponsorCard({
  sponsor,
  size,
  onShowDetails,
  badgeStyle = "mark",
  logoBackground = "grey",
}: {
  sponsor: Sponsor;
  size: "lg" | "md";
  onShowDetails: (sponsor: Sponsor) => void;
  badgeStyle?: NewActivityBadgeStyle;
  logoBackground?: SponsorLogoBackground;
}) {
  const large = size === "lg";
  return (
    <button
      type="button"
      onClick={() => onShowDetails(sponsor)}
      aria-label={cardLabel(sponsor)}
      className={cn(
        "relative flex h-full w-full cursor-pointer flex-col rounded-2xl border bg-white text-left transition-shadow hover:shadow-md",
        large ? "gap-5 p-4" : "gap-3 p-3",
        cardFocus,
      )}
    >
      {sponsor.newActivity && <NewActivityBadge sponsor={sponsor} badgeStyle={badgeStyle} />}
      <LogoBox
        sponsor={sponsor}
        sizes={large ? "(min-width: 768px) 33vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"}
        padding={large ? "p-8" : "p-5"}
        className={LOGO_BACKGROUND[logoBackground]}
      />
      <div className={large ? "px-2 pb-2" : "px-1 pb-1"}>
        <h3
          className={cn(
            "font-arial font-bold tracking-tight text-secondary-black",
            large ? "text-xl md:text-2xl" : "text-base md:text-lg",
          )}
        >
          {sponsor.name}
        </h3>
        {sponsor.description && (
          <p
            className={cn(
              "mt-2 font-serif leading-relaxed text-secondary-black/70",
              large ? "line-clamp-3 text-base" : "line-clamp-2 text-sm",
            )}
          >
            {sponsor.description}
          </p>
        )}
      </div>
    </button>
  );
}

/**
 * A supporter: just the logo, linking to its website. In brand blue (white
 * on the blue page), fading to its own colours on hover or focus, unless
 * set to show in colour.
 *
 * The colour is a box masked by the logo, so a logo with a solid background
 * becomes a solid block; "show in colour" is for those. (An SVG filter
 * would do the same, but Safari drops filtered images when redrawn.)
 */
export function SupporterLogo({
  sponsor,
  onBlue = false,
}: {
  sponsor: Sponsor;
  onBlue?: boolean;
}) {
  const url = sponsorLogoUrl(sponsor);
  // Masks load with CORS when the API is on another origin (locally). A copy
  // cached from a plain <img> lacks CORS headers, so the mask gets its own
  // URL; the API ignores the query.
  const maskUrl = `${url}?mask`;
  const colourLogo = (
    <Image
      src={url}
      alt={sponsor.showInColour ? `${sponsor.name} logo` : ""}
      fill
      sizes="(min-width: 1024px) 16vw, 33vw"
      className={cn(
        "object-contain p-3",
        // Screen readers get the single-colour version.
        !sponsor.showInColour &&
          "opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100",
      )}
      unoptimized
    />
  );
  const logo = sponsor.showInColour ? (
    <div className="relative aspect-[3/2] w-full">{colourLogo}</div>
  ) : (
    <div className="relative aspect-[3/2] w-full">
      <div className="absolute inset-0 p-3">
        <div
          role="img"
          aria-label={`${sponsor.name} logo`}
          className={cn(
            "h-full w-full transition-opacity duration-300 group-hover:opacity-0 group-focus-visible:opacity-0",
            onBlue ? "bg-white" : "bg-primary",
          )}
          style={{
            maskImage: `url("${maskUrl}")`,
            maskSize: "contain",
            maskRepeat: "no-repeat",
            maskPosition: "center",
            WebkitMaskImage: `url("${maskUrl}")`,
            WebkitMaskSize: "contain",
            WebkitMaskRepeat: "no-repeat",
            WebkitMaskPosition: "center",
          }}
        />
      </div>
      {colourLogo}
    </div>
  );

  const className = cn(
    "group block rounded-xl transition-colors",
    onBlue ? "hover:bg-white/10" : "hover:bg-white",
    cardFocus,
  );
  if (!sponsor.websiteUrl) return <div className={className}>{logo}</div>;
  return (
    <a
      href={sponsor.websiteUrl}
      target="_blank"
      rel="noopener noreferrer"
      title={sponsor.name}
      aria-label={`${sponsor.name} (opens in a new tab)`}
      className={className}
    >
      {logo}
    </a>
  );
}
