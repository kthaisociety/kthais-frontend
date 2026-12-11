"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { AsciiGrid } from "@/components/ui/ascii-grid";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { createTiledMask, createWordMask } from "@/components/sponsors/ascii-masks";
import {
  MainPartnerCard,
  SponsorCard,
  SupporterLogo,
  type NewActivityBadgeStyle,
  type SponsorLogoBackground,
} from "@/components/sponsors/sponsor-cards";
import {
  SponsorDetailsDialog,
  type SponsorActivityLayout,
} from "@/components/sponsors/sponsor-details-dialog";
import {
  useSponsors,
  SPONSOR_TIER_PLURALS,
  SPONSOR_TIERS,
  type Sponsor,
  type SponsorTier,
} from "@/hooks/sponsors";

/** White like the other listing pages, or brand blue like the contact page. */
export type SponsorPageBackground = "white" | "blue";

// ---- PLACEHOLDER ----
const INTRO =
  "These companies support KTH AI Society with services and resources that help us run our events, projects and infrastructure.";

// Card widths as flex items, so a short last row is centred. Each calc()
// subtracts the card's share of the row's gaps (gap-6 = 1.5rem, gap-4 =
// 1rem). Per row on phones / desktop: partners 1 / 3, sponsors 2 / 4,
// supporters 3 / 6.
const PARTNER_WIDTH = "w-full md:w-[calc((100%-3rem)/3)]";
const SPONSOR_WIDTH =
  "w-[calc(50%-0.5rem)] md:w-[calc((100%-2rem)/3)] lg:w-[calc(25%-0.75rem)]";
const SUPPORTER_WIDTH =
  "w-[calc((100%-2rem)/3)] sm:w-[calc(25%-0.75rem)] lg:w-[calc((100%-5rem)/6)]";

function Breadcrumb({ onBlue }: { onBlue: boolean }) {
  return (
    <div className="text-sm font-medium">
      <Link
        href="/"
        className={cn(
          "transition-colors",
          onBlue ? "text-white/65 hover:text-white" : "text-secondary-gray hover:text-primary",
        )}
      >
        Home
      </Link>
      <span className={cn("mx-2", onBlue ? "text-white/35" : "text-gray-300")}>/</span>
      <span className={onBlue ? "text-white" : "text-primary"}>Partners</span>
    </div>
  );
}

/** White header with the content in a light panel floating over its edge. */
function WhiteLayout({ mask, children }: { mask?: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <section className="relative bg-white text-secondary-black pt-64 pb-24 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <AsciiGrid
            color="rgba(0, 0, 0, 0.2)"
            cellSize={12}
            logoSrc={mask}
            logoPosition="center"
            logoScale={0.6}
            enableDripping={false}
            className="w-full h-full"
          />
          <div className="absolute bottom-0 left-0 right-0 h-32 bg-linear-to-t from-white via-white/50 to-transparent pointer-events-none" />
        </div>

        <div className="container max-w-7xl relative z-10 mx-auto px-4 md:px-6 pb-8">
          <h4 className="text-3xl mb-2 tracking-tighter">
            <span className="font-times font-normal text-primary">(Our)</span>{" "}
            Partners
          </h4>
          <h1 className="text-5xl md:text-7xl font-bold mb-6 tracking-tighter">Partners</h1>
        </div>
      </section>

      <div className="px-4 sm:px-6 md:px-8 pb-24">
        <section className="relative max-w-7xl mx-auto z-20 -mt-24 bg-neutral-50 rounded-3xl p-4 md:p-8 lg:p-12 shadow-lg border">
          <div className="flex flex-col gap-4 mb-12">
            <Breadcrumb onBlue={false} />
            <p className="text-lg md:text-xl max-w-3xl opacity-95 leading-relaxed font-serif text-secondary-black mt-2">
              {INTRO}
            </p>
          </div>
          {children}
        </section>
      </div>
    </div>
  );
}

/** Like the contact page: brand blue over a tiled ASCII background, cards still white. */
function BlueLayout({ mask, children }: { mask?: string; children: ReactNode }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-primary pb-24 text-white">
      <div className="pointer-events-none absolute inset-0 opacity-50">
        <AsciiGrid
          color="rgba(255, 255, 255, 0.28)"
          cellSize={12}
          logoSrc={mask}
          logoPosition="center"
          logoScale={1.35}
          enableDripping={false}
          className="h-full w-full"
        />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 pt-64 md:px-8">
        <Breadcrumb onBlue />
        <p className="mt-14 font-times text-2xl text-white/80 md:text-3xl">(Our)</p>
        <h1 className="mt-3 font-arial text-[4.25rem] leading-[0.9] font-bold tracking-tight md:text-[7rem] lg:text-[8.5rem]">
          Partners
        </h1>
        <p className="mt-8 max-w-xl font-serif text-lg leading-relaxed text-white/80 md:text-xl">
          {INTRO}
        </p>
        <div className="mt-16 md:mt-20">{children}</div>
      </div>
    </div>
  );
}

function TierSection({
  title,
  onBlue,
  children,
}: {
  title: string;
  onBlue: boolean;
  children: ReactNode;
}) {
  return (
    <section className="space-y-6">
      <h2
        className={cn(
          "border-b pb-3 font-mono text-xs uppercase tracking-[0.2em]",
          onBlue ? "border-white/25 text-white/70" : "border-secondary-black/10 text-secondary-black/60",
        )}
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

function LoadingState({ onBlue }: { onBlue: boolean }) {
  const tone = onBlue ? "bg-white/15" : undefined;
  return (
    <div className="space-y-12">
      <Skeleton className={cn("h-72 w-full rounded-3xl", tone)} />
      <div className="flex flex-wrap justify-center gap-6">
        {["a", "b", "c"].map((key) => (
          <Skeleton key={key} className={cn(PARTNER_WIDTH, "h-64 rounded-2xl", tone)} />
        ))}
      </div>
    </div>
  );
}

export function SponsorsPage({
  background = "white",
  activityLayout = "slides",
  badgeStyle = "mark",
  logoBackground = "grey",
}: {
  background?: SponsorPageBackground;
  /** How the details card shows events and jobs; see SponsorDetailsDialog. */
  activityLayout?: SponsorActivityLayout;
  /** How cards mark new activity; see NewActivityBadgeStyle. */
  badgeStyle?: NewActivityBadgeStyle;
  /** Whether card logos sit in a grey box; see SponsorLogoBackground. */
  logoBackground?: SponsorLogoBackground;
} = {}) {
  const onBlue = background === "blue";
  const [masks, setMasks] = useState<{ word?: string; tiled?: string }>({});
  const { data: sponsors, isLoading, isError } = useSponsors();
  const [selected, setSelected] = useState<Sponsor | null>(null);

  // Drawn once on the client (canvas isn't available on the server).
  useEffect(() => {
    const word = createWordMask("PARTNERS");
    const tiled = createTiledMask("PARTNERS");
    requestAnimationFrame(() => setMasks({ word, tiled }));
  }, []);

  // The API returns display order, which splitting by tier keeps.
  const tiers = useMemo(() => {
    if (!sponsors || sponsors.length === 0) return undefined;
    const groups = Object.fromEntries(SPONSOR_TIERS.map((t) => [t, [] as Sponsor[]])) as Record<
      SponsorTier,
      Sponsor[]
    >;
    for (const sponsor of sponsors) groups[sponsor.tier]?.push(sponsor);
    return groups;
  }, [sponsors]);

  const mutedText = onBlue ? "text-white/80" : "text-secondary-black/70";

  const content = (
    <>
      {isLoading && <LoadingState onBlue={onBlue} />}

      {isError && (
        <p className={cn("font-arial", mutedText)}>
          We couldn&apos;t load our partners right now. Please try again later.
        </p>
      )}

      {sponsors && sponsors.length === 0 && (
        <p className={cn("font-arial", mutedText)}>No partners to show yet.</p>
      )}

      {tiers && (
        <div className="space-y-16">
          {tiers.main_partner[0] && (
            <TierSection title={SPONSOR_TIER_PLURALS.main_partner} onBlue={onBlue}>
              <MainPartnerCard
                sponsor={tiers.main_partner[0]}
                badgeStyle={badgeStyle}
                logoBackground={logoBackground}
              />
            </TierSection>
          )}

          {tiers.partner.length > 0 && (
            <TierSection title={SPONSOR_TIER_PLURALS.partner} onBlue={onBlue}>
              <ul className="flex flex-wrap justify-center gap-6">
                {tiers.partner.map((sponsor) => (
                  <li key={sponsor.id} className={PARTNER_WIDTH}>
                    <SponsorCard sponsor={sponsor} size="lg" onShowDetails={setSelected} badgeStyle={badgeStyle} logoBackground={logoBackground} />
                  </li>
                ))}
              </ul>
            </TierSection>
          )}

          {tiers.sponsor.length > 0 && (
            <TierSection title={SPONSOR_TIER_PLURALS.sponsor} onBlue={onBlue}>
              <ul className="flex flex-wrap justify-center gap-4">
                {tiers.sponsor.map((sponsor) => (
                  <li key={sponsor.id} className={SPONSOR_WIDTH}>
                    <SponsorCard sponsor={sponsor} size="md" onShowDetails={setSelected} badgeStyle={badgeStyle} logoBackground={logoBackground} />
                  </li>
                ))}
              </ul>
            </TierSection>
          )}

          {tiers.supporter.length > 0 && (
            <TierSection title={SPONSOR_TIER_PLURALS.supporter} onBlue={onBlue}>
              <ul className="flex flex-wrap justify-center gap-4">
                {tiers.supporter.map((sponsor) => (
                  <li key={sponsor.id} className={SUPPORTER_WIDTH}>
                    <SupporterLogo sponsor={sponsor} onBlue={onBlue} />
                  </li>
                ))}
              </ul>
            </TierSection>
          )}
        </div>
      )}

      {/* The same address as Contact in the navigation. */}
      <div className="mt-20 flex justify-center">
        <Button
          asChild
          size="lg"
          className={cn(
            "h-14 w-full max-w-sm rounded-full text-base font-semibold",
            onBlue && "bg-white text-primary hover:bg-white/90",
          )}
        >
          <a href="mailto:contact@kthais.com">Partner with us!</a>
        </Button>
      </div>

      <SponsorDetailsDialog
        sponsor={selected}
        onClose={() => setSelected(null)}
        activityLayout={activityLayout}
      />
    </>
  );

  return onBlue ? (
    <BlueLayout mask={masks.tiled}>{content}</BlueLayout>
  ) : (
    <WhiteLayout mask={masks.word}>{content}</WhiteLayout>
  );
}
