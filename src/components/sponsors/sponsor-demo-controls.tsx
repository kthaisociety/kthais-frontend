"use client";

// DEMO ONLY, not meant to be merged: a floating panel for switching between
// sponsor page ideas live, e.g. in a meeting. Revert the commit that added
// this file (and the route change with it) before merging.

import { useEffect, useState } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  SponsorsPage,
  type SponsorPageBackground,
} from "@/components/sponsors/sponsors-page";
import type { SponsorActivityLayout } from "@/components/sponsors/sponsor-details-dialog";
import type { NewActivityBadgeStyle, SponsorLogoBackground } from "@/components/sponsors/sponsor-cards";

type DemoOptions = {
  background: SponsorPageBackground;
  activityLayout: SponsorActivityLayout;
  badgeStyle: NewActivityBadgeStyle;
  logoBackground: SponsorLogoBackground;
};

const DEFAULT_OPTIONS: DemoOptions = {
  background: "white",
  activityLayout: "slides",
  badgeStyle: "mark",
  logoBackground: "grey",
};
const BADGE_STYLES: NewActivityBadgeStyle[] = ["mark", "count", "dot"];

function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm text-muted-foreground">{label}</span>
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        value={value}
        // Radix reports "" when the selected item is clicked again; keep the
        // current choice instead of ending up with none.
        onValueChange={(next) => next && onChange(next as T)}
        aria-label={label}
      >
        {options.map((option) => (
          <ToggleGroupItem
            key={option.value}
            value={option.value}
            // The default "on" style is a faint grey; in a live demo it has
            // to be obvious which option is active.
            className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:hover:bg-primary/90 data-[state=on]:hover:text-primary-foreground"
          >
            {option.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}

function DemoPanel({
  options,
  onChange,
}: {
  options: DemoOptions;
  onChange: (options: DemoOptions) => void;
}) {
  const [open, setOpen] = useState(true);
  const set = <K extends keyof DemoOptions>(key: K, value: DemoOptions[K]) =>
    onChange({ ...options, [key]: value });

  return (
    <div className="fixed inset-x-4 bottom-4 z-50 sm:left-auto sm:right-4 sm:w-[20rem]">
      <div className="rounded-2xl border bg-background/95 text-foreground shadow-xl backdrop-blur">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left"
        >
          <span className="flex items-center gap-2 text-sm font-semibold">
            <SlidersHorizontal className="h-4 w-4 text-primary" />
            Demo: sponsor page ideas
          </span>
          <ChevronDown
            className="h-4 w-4 transition-transform"
            style={{ transform: open ? "rotate(180deg)" : undefined }}
          />
        </button>

        {open && (
          <div className="space-y-3 border-t px-4 pb-4 pt-3">
            <Choice
              label="Background"
              value={options.background}
              options={[
                { value: "white", label: "White" },
                { value: "blue", label: "Blue" },
              ]}
              onChange={(v) => set("background", v)}
            />
            <Choice
              label="Events and jobs"
              value={options.activityLayout}
              options={[
                { value: "slides", label: "Slides" },
                { value: "cards", label: "Cards" },
              ]}
              onChange={(v) => set("activityLayout", v)}
            />
            <Choice
              label="New activity"
              value={options.badgeStyle}
              options={[
                { value: "mark", label: "(!)" },
                { value: "count", label: "(2)" },
                { value: "dot", label: "Dot" },
              ]}
              onChange={(v) => set("badgeStyle", v)}
            />
            <Choice
              label="Logo box"
              value={options.logoBackground}
              options={[
                { value: "grey", label: "Grey" },
                { value: "none", label: "None" },
              ]}
              onChange={(v) => set("logoBackground", v)}
            />
          </div>
        )}
      </div>
    </div>
  );
}

/** The partners page with the demo panel on top. */
export function SponsorsPageDemo() {
  const [options, setOptions] = useState<DemoOptions>(DEFAULT_OPTIONS);

  // ?background=blue, ?activity=cards, ?badge=count|dot and ?logobox=none
  // open the page with those options already picked, handy for sharing a
  // link to one version.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const background = params.get("background");
    const activity = params.get("activity");
    const badge = params.get("badge") as NewActivityBadgeStyle | null;
    const logoBox = params.get("logobox");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOptions((current) => ({
      ...current,
      ...(background === "blue" || background === "white" ? { background } : {}),
      ...(activity === "slides" || activity === "cards" ? { activityLayout: activity } : {}),
      ...(badge && BADGE_STYLES.includes(badge) ? { badgeStyle: badge } : {}),
      ...(logoBox === "grey" || logoBox === "none" ? { logoBackground: logoBox } : {}),
    }));
  }, []);

  return (
    <>
      <SponsorsPage
        background={options.background}
        activityLayout={options.activityLayout}
        badgeStyle={options.badgeStyle}
        logoBackground={options.logoBackground}
      />
      <DemoPanel options={options} onChange={setOptions} />
    </>
  );
}
