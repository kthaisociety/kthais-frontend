"use client";

// A sponsor's events and jobs, for the details card and the main partner's page.

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  sponsorEventPhotoUrl,
  sponsorLogoUrl,
  useSponsorActivity,
  type Sponsor,
  type SponsorEvent,
  type SponsorJob,
} from "@/hooks/sponsors";
import { formatDay, formatEventDate, MEDIA_SIZES } from "@/components/sponsors/sponsor-activity-format";

/** The image area of every slide and card. */
export function Media({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("relative aspect-[3/2] w-full overflow-hidden rounded-xl border bg-white", className)}>
      {children}
    </div>
  );
}

export function LogoMedia({ sponsor }: { sponsor: Sponsor }) {
  return (
    <Media>
      <Image
        src={sponsorLogoUrl(sponsor)}
        alt={`${sponsor.name} logo`}
        fill
        sizes={MEDIA_SIZES}
        className="object-contain p-10"
        unoptimized
      />
    </Media>
  );
}

/**
 * An event's Luma cover, then its photos, with thumbnails to switch between
 * them. The sponsor's logo when it has none.
 */
export function EventGallery({
  sponsor,
  event,
  sizes,
  compact = false,
}: {
  sponsor: Sponsor;
  event: SponsorEvent;
  sizes: string;
  /** Smaller thumbnails, for the event cards. */
  compact?: boolean;
}) {
  const images = [
    ...(event.coverUrl ? [{ key: "cover", src: event.coverUrl, alt: `Cover image for ${event.name}` }] : []),
    ...event.photos.map((photo, i) => ({
      key: photo.id,
      src: sponsorEventPhotoUrl(sponsor.id, event.id, photo.id),
      alt: `Photo ${i + 1} from ${event.name}`,
    })),
  ];
  const [shown, setShown] = useState(0);
  const current = images[shown];

  return (
    <>
      {current ? (
        <Media className="bg-neutral-100">
          <Image src={current.src} alt={current.alt} fill sizes={sizes} className="object-cover" unoptimized />
        </Media>
      ) : (
        <LogoMedia sponsor={sponsor} />
      )}
      {images.length > 1 && (
        <div className={cn("flex overflow-x-auto pb-1", compact ? "gap-1.5" : "gap-2")}>
          {images.map((image, i) => (
            <button
              key={image.key}
              type="button"
              onClick={() => setShown(i)}
              aria-label={`Show image ${i + 1} of ${images.length} from ${event.name}`}
              aria-pressed={i === shown}
              className={cn(
                "relative shrink-0 overflow-hidden rounded-md border-2 transition-opacity",
                compact ? "h-9 w-12" : "h-12 w-16",
                i === shown ? "border-primary" : "border-transparent opacity-70 hover:opacity-100",
              )}
            >
              <Image src={image.src} alt="" fill sizes="64px" className="object-cover" unoptimized />
            </button>
          ))}
        </div>
      )}
    </>
  );
}

/** Links Luma events to their page on this site, and hand-entered ones to the admin's link, if any. */
export function EventButton({ event, upcoming, size }: { event: SponsorEvent; upcoming: boolean; size?: "sm" }) {
  const onSite = !event.lumaEventId.startsWith("manual-");
  const href = onSite ? `/events/${encodeURIComponent(event.lumaEventId)}` : event.url;
  if (!href) return null;
  return (
    <div className="flex">
      <Button asChild size={size} variant={upcoming ? "default" : "outline"}>
        {onSite ? (
          <Link href={href}>{upcoming ? "See event and sign up" : "See event"}</Link>
        ) : (
          <a href={href} target="_blank" rel="noopener noreferrer">
            See event
            <ExternalLink className="h-4 w-4" />
          </a>
        )}
      </Button>
    </div>
  );
}

/** An event as a small card. */
export function EventCard({ sponsor, event, upcoming }: { sponsor: Sponsor; event: SponsorEvent; upcoming: boolean }) {
  return (
    <article className="grid content-start gap-3 rounded-xl border p-3">
      <EventGallery
        sponsor={sponsor}
        event={event}
        sizes="(min-width: 1024px) 320px, (min-width: 640px) 288px, 100vw"
        compact
      />
      <div className="space-y-1 px-1">
        <p className="text-sm text-muted-foreground">{formatEventDate(event.startAt, upcoming)}</p>
        <h4 className="font-heading text-lg leading-snug font-medium">{event.name}</h4>
        {event.description && (
          <p className="line-clamp-4 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
            {event.description}
          </p>
        )}
      </div>
      <div className="px-1 pb-1">
        <EventButton event={event} upcoming={upcoming} size="sm" />
      </div>
    </article>
  );
}

/** A job as a small card. */
export function JobCard({ job }: { job: SponsorJob }) {
  const details = [job.jobType, job.location].filter(Boolean).join(" · ");
  return (
    <article className="grid content-start gap-3 rounded-xl border p-4">
      <div className="space-y-1">
        <h4 className="font-heading text-lg leading-snug font-medium">{job.title}</h4>
        {details && <p className="text-sm text-muted-foreground">{details}</p>}
        <p className="text-sm text-muted-foreground">Apply by {formatDay(job.endDate)}</p>
      </div>
      <div className="flex">
        <Button asChild size="sm">
          <Link href={`/business/jobs/${encodeURIComponent(job.id)}`}>See job</Link>
        </Button>
      </div>
    </article>
  );
}

export function CardSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="border-b pb-2 font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
        {title}
      </h3>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </section>
  );
}

/** A sponsor's upcoming events, open jobs and past events, each as a section of cards. */
export function SponsorActivityCards({ sponsor }: { sponsor: Sponsor }) {
  const { data: activity, isLoading } = useSponsorActivity(sponsor.id);
  // Fixed on mount, so an event doesn't switch sections while shown.
  const [now] = useState(() => new Date());
  if (isLoading) return <Skeleton className="h-64 w-full rounded-2xl" />;
  if (!activity) return null;

  const upcoming = activity.events.filter((e) => new Date(e.startAt) >= now);
  const past = activity.events.filter((e) => new Date(e.startAt) < now);
  return (
    <div className="space-y-10">
      {upcoming.length > 0 && (
        <CardSection title="Upcoming events">
          {upcoming.map((event) => (
            <EventCard key={event.id} sponsor={sponsor} event={event} upcoming />
          ))}
        </CardSection>
      )}
      {activity.jobs.length > 0 && (
        <CardSection title="Open jobs">
          {activity.jobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </CardSection>
      )}
      {past.length > 0 && (
        <CardSection title="Past events">
          {past.map((event) => (
            <EventCard key={event.id} sponsor={sponsor} event={event} upcoming={false} />
          ))}
        </CardSection>
      )}
    </div>
  );
}
