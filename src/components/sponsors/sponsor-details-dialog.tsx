"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  EventButton,
  EventGallery,
  LogoMedia,
  SponsorActivityCards,
} from "@/components/sponsors/sponsor-activity";
import { formatDay, formatEventDate, MEDIA_SIZES } from "@/components/sponsors/sponsor-activity-format";
import {
  useSponsorActivity,
  SPONSOR_TIER_LABELS,
  type Sponsor,
  type SponsorEvent,
  type SponsorJob,
} from "@/hooks/sponsors";

type Slide =
  | { kind: "about" }
  | { kind: "event"; event: SponsorEvent; upcoming: boolean }
  | { kind: "job"; job: SponsorJob };

/** About, then upcoming events, open jobs and past events, in the API's order. */
function buildSlides(events: SponsorEvent[], jobs: SponsorJob[], now: Date): Slide[] {
  const upcoming = events.filter((e) => new Date(e.startAt) >= now);
  const past = events.filter((e) => new Date(e.startAt) < now);
  return [
    { kind: "about" },
    ...upcoming.map((event) => ({ kind: "event" as const, event, upcoming: true })),
    ...jobs.map((job) => ({ kind: "job" as const, job })),
    ...past.map((event) => ({ kind: "event" as const, event, upcoming: false })),
  ];
}

/** A slide's image and text: stacked on narrow screens, side by side on wide ones. */
function SlideLayout({ media, children }: { media: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-4 lg:grid-cols-[3fr_2fr] lg:items-center lg:gap-10">
      <div className="grid gap-3">{media}</div>
      <div className="grid content-start gap-4">{children}</div>
    </div>
  );
}

/** The label above a slide's title, e.g. "Partner" or "Upcoming event". */
function Kicker({ children }: { children: ReactNode }) {
  return <p className="text-sm font-medium text-primary">{children}</p>;
}

/**
 * An event or job slide's heading. Not a DialogTitle: all slides are in the
 * page at once, and the dialog's one title is the sponsor's name on About.
 */
function SlideHeader({ kicker, title, children }: { kicker: string; title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 text-left">
      <Kicker>{kicker}</Kicker>
      <h3 className="font-heading text-2xl leading-tight font-medium tracking-tight lg:text-3xl">{title}</h3>
      <p className="text-base text-muted-foreground">{children}</p>
    </div>
  );
}

function AboutSlide({ sponsor }: { sponsor: Sponsor }) {
  return (
    <SlideLayout media={<LogoMedia sponsor={sponsor} />}>
      <DialogHeader className="text-left">
        <Kicker>{SPONSOR_TIER_LABELS[sponsor.tier]}</Kicker>
        <DialogTitle className="text-2xl leading-tight tracking-tight lg:text-3xl">{sponsor.name}</DialogTitle>
        {sponsor.description ? (
          <DialogDescription className="whitespace-pre-line text-base leading-relaxed">
            {sponsor.description}
          </DialogDescription>
        ) : (
          <DialogDescription className="sr-only">About {sponsor.name}</DialogDescription>
        )}
      </DialogHeader>
      {sponsor.websiteUrl && (
        <div className="flex">
          <Button asChild>
            <a href={sponsor.websiteUrl} target="_blank" rel="noopener noreferrer">
              Visit website
              <ExternalLink className="h-4 w-4" />
            </a>
          </Button>
        </div>
      )}
    </SlideLayout>
  );
}

function EventSlide({ sponsor, event, upcoming }: { sponsor: Sponsor; event: SponsorEvent; upcoming: boolean }) {
  return (
    <SlideLayout media={<EventGallery sponsor={sponsor} event={event} sizes={MEDIA_SIZES} />}>
      <SlideHeader
        kicker={`${upcoming ? "Upcoming event" : "Past event"} with ${sponsor.name}`}
        title={event.name}
      >
        {formatEventDate(event.startAt, upcoming)}
      </SlideHeader>
      {event.description && (
        <p className="whitespace-pre-line text-base leading-relaxed text-muted-foreground">
          {event.description}
        </p>
      )}
      <EventButton event={event} upcoming={upcoming} />
    </SlideLayout>
  );
}

function JobSlide({ sponsor, job }: { sponsor: Sponsor; job: SponsorJob }) {
  const details = [job.jobType, job.location].filter(Boolean).join(" · ");
  return (
    <SlideLayout media={<LogoMedia sponsor={sponsor} />}>
      <SlideHeader kicker={`Job at ${sponsor.name}`} title={job.title}>
        {details}
        {details && <br />}
        Apply by {formatDay(job.endDate)}
      </SlideHeader>
      <div className="flex">
        <Button asChild>
          <Link href={`/business/jobs/${encodeURIComponent(job.id)}`}>See job</Link>
        </Button>
      </div>
    </SlideLayout>
  );
}

function slideKey(slide: Slide) {
  if (slide.kind === "about") return "about";
  if (slide.kind === "job") return `job-${slide.job.id}`;
  return `event-${slide.event.id}`;
}

function slideLabel(slide: Slide) {
  if (slide.kind === "about") return "About";
  if (slide.kind === "job") return slide.job.title;
  return slide.event.name;
}

/** The slides for one sponsor. Keyed by sponsor, so it starts on "About" each time. */
function SponsorSlides({ sponsor }: { sponsor: Sponsor }) {
  const { data: activity } = useSponsorActivity(sponsor.id);
  const [index, setIndex] = useState(0);
  // Fixed on open, so an event doesn't switch between upcoming and past.
  const [now] = useState(() => new Date());
  const slides = activity ? buildSlides(activity.events, activity.jobs, now) : [{ kind: "about" } as Slide];
  const current = slides[Math.min(index, slides.length - 1)];
  const count = slides.length;

  const go = (offset: number) => setIndex((i) => (i + offset + count) % count);

  // ← and → switch slides wherever focus is (it starts on the close button,
  // outside this component), except in a text field.
  useEffect(() => {
    if (count < 2) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      const offset = e.key === "ArrowRight" ? 1 : -1;
      setIndex((i) => (i + offset + count) % count);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [count]);

  return (
    <div
      className="space-y-4"
      role="region"
      aria-roledescription="carousel"
      aria-label={`About ${sponsor.name}`}
    >
      {/* All slides share one grid cell, so the dialog is as tall as the
          tallest and the arrows don't move. */}
      <div className="grid">
        {slides.map((slide, i) => {
          const isCurrent = i === Math.min(index, count - 1);
          return (
            <div
              key={slideKey(slide)}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}: ${slideLabel(slide)}`}
              aria-hidden={!isCurrent}
              inert={!isCurrent}
              className={cn("col-start-1 row-start-1", !isCurrent && "invisible")}
            >
              {slide.kind === "about" && <AboutSlide sponsor={sponsor} />}
              {slide.kind === "event" && <EventSlide sponsor={sponsor} event={slide.event} upcoming={slide.upcoming} />}
              {slide.kind === "job" && <JobSlide sponsor={sponsor} job={slide.job} />}
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <div className="flex items-center justify-between gap-3 border-t pt-4">
          <Button type="button" variant="outline" size="icon" onClick={() => go(-1)} aria-label="Previous">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="flex flex-wrap justify-center gap-1.5">
            {slides.map((slide, i) => (
              <button
                key={slideKey(slide)}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Go to ${i + 1} of ${count}: ${slideLabel(slide)}`}
                aria-current={i === index}
                className={cn(
                  "h-2 rounded-full transition-all",
                  i === index ? "w-6 bg-primary" : "w-2 bg-secondary-black/20 hover:bg-secondary-black/40",
                )}
              />
            ))}
          </div>
          <Button type="button" variant="outline" size="icon" onClick={() => go(1)} aria-label="Next">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {count > 1 ? `${index + 1} of ${count}: ${slideLabel(current)}` : ""}
      </p>
    </div>
  );
}

/** The cards layout: the sponsor's details, then its activity as cards. */
function SponsorCards({ sponsor }: { sponsor: Sponsor }) {
  return (
    <div className="space-y-10">
      <AboutSlide sponsor={sponsor} />
      <SponsorActivityCards sponsor={sponsor} />
    </div>
  );
}

/** Whether the details card shows events and jobs as slides or as cards below the details. */
export type SponsorActivityLayout = "slides" | "cards";

/** The details card opened from partner and sponsor cards. */
export function SponsorDetailsDialog({
  sponsor,
  onClose,
  activityLayout = "slides",
}: {
  sponsor: Sponsor | null;
  onClose: () => void;
  activityLayout?: SponsorActivityLayout;
}) {
  return (
    <Dialog open={!!sponsor} onOpenChange={(open) => !open && onClose()}>
      {/* pt-12 keeps the close button above the image instead of on top of it. */}
      <DialogContent className="max-h-[90vh] overflow-y-auto pt-12 sm:max-w-xl lg:max-w-5xl lg:p-10 lg:pt-14">
        {sponsor &&
          (activityLayout === "cards" ? (
            <SponsorCards key={sponsor.id} sponsor={sponsor} />
          ) : (
            <SponsorSlides key={sponsor.id} sponsor={sponsor} />
          ))}
      </DialogContent>
    </Dialog>
  );
}
