"use client";

// The main partner's own page, opened from its card on the partners page.
// For now: its details and activity cards. The rest is up to the partner.

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { AsciiGrid } from "@/components/ui/ascii-grid";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SponsorActivityCards } from "@/components/sponsors/sponsor-activity";
import { createWordMask } from "@/components/sponsors/ascii-masks";
import { sponsorLogoUrl, useSponsors } from "@/hooks/sponsors";

export function MainPartnerPage() {
  const { data: sponsors, isLoading, isError } = useSponsors();
  const partner = sponsors?.find((s) => s.tier === "main_partner");
  const [mask, setMask] = useState<string>();

  useEffect(() => {
    const word = createWordMask("PARTNER");
    requestAnimationFrame(() => setMask(word));
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <section className="relative overflow-hidden bg-white pt-64 pb-24 text-secondary-black">
        <div className="pointer-events-none absolute inset-0">
          <AsciiGrid
            color="rgba(0, 0, 0, 0.2)"
            cellSize={12}
            logoSrc={mask}
            logoPosition="center"
            logoScale={0.6}
            enableDripping={false}
            className="h-full w-full"
          />
          <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-32 bg-linear-to-t from-white via-white/50 to-transparent" />
        </div>
        <div className="container relative z-10 mx-auto max-w-7xl px-4 pb-8 md:px-6">
          <h4 className="mb-2 text-3xl tracking-tighter">
            <span className="font-times font-normal text-primary">(Main)</span> Partner
          </h4>
          <h1 className="mb-6 text-5xl font-bold tracking-tighter md:text-7xl">
            {partner?.name ?? (isLoading ? " " : "Main partner")}
          </h1>
        </div>
      </section>

      <div className="px-4 pb-24 sm:px-6 md:px-8">
        <section className="relative z-20 mx-auto -mt-24 max-w-7xl rounded-3xl border bg-neutral-50 p-4 shadow-lg md:p-8 lg:p-12">
          <div className="mb-10 text-sm font-medium">
            <Link href="/" className="text-secondary-gray transition-colors hover:text-primary">
              Home
            </Link>
            <span className="mx-2 text-gray-300">/</span>
            <Link href="/partners" className="text-secondary-gray transition-colors hover:text-primary">
              Partners
            </Link>
            <span className="mx-2 text-gray-300">/</span>
            <span className="text-primary">{partner?.name ?? "Main partner"}</span>
          </div>

          {isLoading && <Skeleton className="h-72 w-full rounded-3xl" />}
          {isError && (
            <p className="font-arial text-secondary-black/70">
              We couldn&apos;t load our main partner right now. Please try again later.
            </p>
          )}
          {sponsors && !partner && (
            <p className="font-arial text-secondary-black/70">
              We don&apos;t have a main partner at the moment.{" "}
              <Link href="/partners" className="text-primary hover:underline">
                See all our partners
              </Link>
              .
            </p>
          )}

          {partner && (
            <div className="space-y-16">
              <div className="grid items-center gap-8 rounded-3xl border bg-white p-4 md:grid-cols-2 md:gap-12 md:p-8">
                <div className="relative aspect-[3/2] w-full">
                  <Image
                    src={sponsorLogoUrl(partner)}
                    alt={`${partner.name} logo`}
                    fill
                    priority
                    sizes="(min-width: 768px) 50vw, 100vw"
                    className="object-contain p-8 md:p-12"
                    unoptimized
                  />
                </div>
                <div className="space-y-6">
                  {partner.description && (
                    <p className="whitespace-pre-line font-serif text-lg leading-relaxed text-secondary-black/80 md:text-xl">
                      {partner.description}
                    </p>
                  )}
                  {partner.websiteUrl && (
                    <Button asChild>
                      <a href={partner.websiteUrl} target="_blank" rel="noopener noreferrer">
                        Visit website
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </Button>
                  )}
                </div>
              </div>

              <SponsorActivityCards sponsor={partner} />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
