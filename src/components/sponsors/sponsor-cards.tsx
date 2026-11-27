"use client";

import Image from "next/image";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  sponsorLogoUrl,
  SPONSOR_TIER_LABELS,
  type Sponsor,
} from "@/hooks/sponsors";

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

/** The main partner: one wide card that opens the details card. */
export function MainPartnerCard({
  sponsor,
  onShowDetails,
}: {
  sponsor: Sponsor;
  onShowDetails: (sponsor: Sponsor) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onShowDetails(sponsor)}
      aria-label={`More about ${sponsor.name}`}
      className={cn(
        "group grid w-full cursor-pointer items-center gap-6 rounded-3xl border bg-white p-4 text-left transition-shadow hover:shadow-lg md:grid-cols-2 md:gap-12 md:p-6",
        cardFocus,
      )}
    >
      <LogoBox
        sponsor={sponsor}
        sizes="(min-width: 768px) 50vw, 100vw"
        padding="p-10 md:p-14"
        className="border-0 bg-neutral-50"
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
    </button>
  );
}

/** A partner (larger) or sponsor card: logo, name and the start of the description. Opens the details card. */
export function SponsorCard({
  sponsor,
  size,
  onShowDetails,
}: {
  sponsor: Sponsor;
  size: "lg" | "md";
  onShowDetails: (sponsor: Sponsor) => void;
}) {
  const large = size === "lg";
  return (
    <button
      type="button"
      onClick={() => onShowDetails(sponsor)}
      aria-label={`More about ${sponsor.name}`}
      className={cn(
        "flex h-full w-full cursor-pointer flex-col rounded-2xl border bg-white text-left transition-shadow hover:shadow-md",
        large ? "gap-5 p-4" : "gap-3 p-3",
        cardFocus,
      )}
    >
      <LogoBox
        sponsor={sponsor}
        sizes={large ? "(min-width: 768px) 33vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"}
        padding={large ? "p-8" : "p-5"}
        className="border-0 bg-neutral-50"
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

/** The details card opened from main partner, partner and sponsor cards. */
export function SponsorDetailsDialog({
  sponsor,
  onClose,
}: {
  sponsor: Sponsor | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={!!sponsor} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        {sponsor && (
          <>
            <div className="relative aspect-[3/2] w-full rounded-xl border bg-white">
              <Image
                src={sponsorLogoUrl(sponsor)}
                alt={`${sponsor.name} logo`}
                fill
                sizes="(min-width: 640px) 512px, 100vw"
                className="object-contain p-10"
                unoptimized
              />
            </div>
            <DialogHeader>
              <p className="text-sm font-medium text-primary">
                {SPONSOR_TIER_LABELS[sponsor.tier]}
              </p>
              <DialogTitle className="text-2xl tracking-tight">{sponsor.name}</DialogTitle>
              {sponsor.description ? (
                <DialogDescription className="whitespace-pre-line text-base leading-relaxed">
                  {sponsor.description}
                </DialogDescription>
              ) : (
                <DialogDescription className="sr-only">
                  About {sponsor.name}
                </DialogDescription>
              )}
            </DialogHeader>
            {sponsor.websiteUrl && (
              <DialogFooter>
                <Button asChild>
                  <a href={sponsor.websiteUrl} target="_blank" rel="noopener noreferrer">
                    Visit website
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </Button>
              </DialogFooter>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
