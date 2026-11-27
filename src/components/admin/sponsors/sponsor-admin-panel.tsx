"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { ArrowDown, ArrowUp, ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  useDeleteSponsor,
  useReorderSponsors,
  useSponsors,
  sponsorLogoUrl,
  SPONSOR_TIER_LIMITS,
  SPONSOR_TIER_PLURALS,
  SPONSOR_TIERS,
  type Sponsor,
  type SponsorTier,
} from "@/hooks/sponsors";
import { AdminFormSheet } from "@/components/admin/admin-form-sheet";
import { SponsorForm } from "@/components/admin/sponsors/sponsor-form";
import { SponsorEventsEditor } from "@/components/admin/sponsors/sponsor-events-editor";
import { useCompanies } from "@/hooks/companies";

function sameIds(a: string[], b: Sponsor[]) {
  if (a.length !== b.length) return false;
  const ids = new Set(b.map((s) => s.id));
  return a.every((id) => ids.has(id));
}

/** Splits an ordered list into one list per tier, keeping the order within each. */
function groupByTier(sponsors: Sponsor[]): Record<SponsorTier, Sponsor[]> {
  const groups = Object.fromEntries(SPONSOR_TIERS.map((t) => [t, [] as Sponsor[]])) as Record<
    SponsorTier,
    Sponsor[]
  >;
  for (const sponsor of sponsors) groups[sponsor.tier].push(sponsor);
  return groups;
}

const EMPTY_TIER_TEXT: Record<SponsorTier, string> = {
  main_partner: "No main partner yet.",
  partner: "No partners yet.",
  sponsor: "No sponsors in this tier yet.",
  supporter: "No supporters yet.",
};

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

/** Events, open jobs and the new activity mark, for sponsors with a card (not supporters). */
function ActivitySummary({ sponsor, companyName }: { sponsor: Sponsor; companyName?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 pt-1">
      <Badge variant="secondary">{plural(sponsor.eventCount, "event", "events")}</Badge>
      {sponsor.companyId ? (
        <Badge variant="secondary" title={companyName ? `Jobs from ${companyName}` : undefined}>
          {plural(sponsor.openJobCount, "open job", "open jobs")}
          {companyName ? ` · ${companyName}` : ""}
        </Badge>
      ) : (
        <Badge variant="outline" className="text-muted-foreground">
          No company linked
        </Badge>
      )}
      {sponsor.newActivity && <Badge>New activity</Badge>}
    </div>
  );
}

export function SponsorAdminPanel() {
  const { data: sponsors, isLoading, isError } = useSponsors();
  const { companies } = useCompanies();
  const companyNames = useMemo(
    () => new Map(companies.map((c) => [c.id, c.name])),
    [companies],
  );
  const { mutate: deleteSponsor, isPending: isDeleting } = useDeleteSponsor();
  const { mutate: saveOrder, isPending: isSavingOrder } = useReorderSponsors();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<Sponsor | null>(null);
  // Unsaved order, as IDs. Ignored once a sponsor is added or removed, so it can't be saved stale.
  const [draftIds, setDraftIds] = useState<string[] | null>(null);
  // Read out by screen readers after each move (see the aria-live region).
  const [moveAnnouncement, setMoveAnnouncement] = useState("");

  const hasDraft = !!(draftIds && sponsors && sameIds(draftIds, sponsors));
  const groups = useMemo(() => {
    if (!sponsors) return undefined;
    if (!hasDraft || !draftIds) return groupByTier(sponsors);
    const byId = new Map(sponsors.map((s) => [s.id, s]));
    return groupByTier(draftIds.map((id) => byId.get(id)!));
  }, [sponsors, draftIds, hasDraft]);

  // A move swaps neighbours within a tier. The saved order is the tiers one after another.
  const move = (tier: SponsorTier, index: number, offset: -1 | 1) => {
    if (!groups) return;
    const list = [...groups[tier]];
    const target = index + offset;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    const next = { ...groups, [tier]: list };
    setDraftIds(SPONSOR_TIERS.flatMap((t) => next[t].map((s) => s.id)));
    setMoveAnnouncement(
      `${list[target].name} moved to position ${target + 1} of ${list.length} among ${SPONSOR_TIER_PLURALS[tier].toLowerCase()}.`,
    );
  };

  // Cleared only on success, so a failed save can be retried. After a 409 the
  // refetched list no longer matches, which drops the draft.
  const handleSaveOrder = () => {
    if (!draftIds) return;
    saveOrder(draftIds, { onSuccess: () => setDraftIds(null) });
  };

  return (
    <section className="space-y-6">
      <div className="flex justify-end">
        <Button onClick={() => setIsFormOpen(true)}>
          <Plus className="h-4 w-4" />
          New Sponsor
        </Button>
      </div>

      <AdminFormSheet
        open={isFormOpen}
        title="New Sponsor"
        description="Sponsors appear on the public partners page as soon as they are added."
        onClose={() => setIsFormOpen(false)}
      >
        {isFormOpen && <SponsorForm onClose={() => setIsFormOpen(false)} />}
      </AdminFormSheet>

      <AdminFormSheet
        open={editing !== null}
        title="Edit Sponsor"
        description="Changes show on the public partners page as soon as you save."
        onClose={() => setEditing(null)}
      >
        {editing && (
          // Keyed so switching sponsors starts from that sponsor's values.
          <SponsorForm key={editing.id} sponsor={editing} onClose={() => setEditing(null)}>
            {/* These save on their own, not with "Save changes". */}
            <div className="border-t pt-6">
              <SponsorEventsEditor sponsor={editing} />
            </div>
          </SponsorForm>
        )}
      </AdminFormSheet>

      <Card>
        <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <CardTitle>All Sponsors</CardTitle>
            <CardDescription>
              {hasDraft
                ? "You have unsaved changes to the order."
                : "Grouped by tier, in the order they're shown. Use the arrows to rearrange within a tier."}
            </CardDescription>
          </div>
          {hasDraft && (
            <div className="flex shrink-0 gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDraftIds(null)}
                disabled={isSavingOrder}
              >
                Reset
              </Button>
              <Button size="sm" onClick={handleSaveOrder} disabled={isSavingOrder}>
                {isSavingOrder ? "Saving..." : "Save order"}
              </Button>
            </div>
          )}
        </CardHeader>
        <CardContent className="space-y-8">
          <p className="sr-only" aria-live="polite">
            {moveAnnouncement}
          </p>
          {isLoading && (
            <p className="text-sm text-muted-foreground">Loading sponsors...</p>
          )}
          {isError && (
            <p className="text-sm text-destructive">Failed to load sponsors.</p>
          )}

          {groups &&
            SPONSOR_TIERS.map((tier) => {
              const list = groups[tier];
              const limit = SPONSOR_TIER_LIMITS[tier];
              return (
                <div key={tier} className="space-y-3">
                  <h3 className="flex items-baseline gap-2 text-sm font-semibold">
                    {SPONSOR_TIER_PLURALS[tier]}
                    <span className="font-normal text-muted-foreground tabular-nums">
                      {limit === undefined ? list.length : `${list.length} / ${limit}`}
                    </span>
                  </h3>
                  <div className="rounded-md border">
                    {list.length === 0 ? (
                      <div className="p-6 text-center text-sm text-muted-foreground">
                        {EMPTY_TIER_TEXT[tier]}
                      </div>
                    ) : (
                      <div className="divide-y">
                        {list.map((sponsor, index) => (
                          <div
                            key={sponsor.id}
                            className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center hover:bg-secondary/10 transition-colors"
                          >
                            <div className="flex items-center gap-4 flex-1 overflow-hidden">
                              <div className="flex shrink-0 flex-col gap-1">
                                <Button
                                  variant="outline"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() => move(tier, index, -1)}
                                  disabled={index === 0 || isSavingOrder}
                                  aria-label={`Move ${sponsor.name} up`}
                                >
                                  <ArrowUp className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="outline"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() => move(tier, index, 1)}
                                  disabled={index === list.length - 1 || isSavingOrder}
                                  aria-label={`Move ${sponsor.name} down`}
                                >
                                  <ArrowDown className="h-4 w-4" />
                                </Button>
                              </div>
                              <Image
                                src={sponsorLogoUrl(sponsor)}
                                alt={`${sponsor.name} logo`}
                                width={72}
                                height={48}
                                className="h-12 w-[72px] shrink-0 rounded-md object-contain border bg-white p-1"
                                unoptimized
                              />
                              <div className="space-y-1 overflow-hidden">
                                <p className="flex items-center gap-2 font-medium">
                                  {sponsor.name}
                                  {tier === "supporter" && sponsor.showInColour && (
                                    <Badge variant="outline">In colour</Badge>
                                  )}
                                </p>
                                <p className="text-sm text-muted-foreground truncate">
                                  {sponsor.websiteUrl ? (
                                    <a
                                      href={sponsor.websiteUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 hover:underline"
                                    >
                                      {sponsor.websiteUrl}
                                      <ExternalLink className="h-3 w-3" />
                                    </a>
                                  ) : (
                                    "No website link"
                                  )}
                                </p>
                                {tier !== "supporter" && (
                                  <p className="text-sm text-muted-foreground line-clamp-1">
                                    {sponsor.description || (
                                      <span className="italic">No description</span>
                                    )}
                                  </p>
                                )}
                                {tier !== "supporter" && (
                                  <ActivitySummary
                                    sponsor={sponsor}
                                    companyName={
                                      sponsor.companyId ? companyNames.get(sponsor.companyId) : undefined
                                    }
                                  />
                                )}
                              </div>
                            </div>

                            <div className="flex shrink-0 gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setEditing(sponsor)}
                              >
                                <Pencil className="mr-2 h-4 w-4" />
                                Edit
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    disabled={isDeleting || hasDraft || isSavingOrder}
                                    title={hasDraft ? "Save or reset the order first" : undefined}
                                  >
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Remove
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Remove {sponsor.name}?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      <strong>{sponsor.name}</strong> will be removed from the
                                      sponsors page right away, along with its logo, linked
                                      events and event photos. To show them again, add them as
                                      a new sponsor.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => deleteSponsor(sponsor.id)}
                                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                    >
                                      Yes, remove sponsor
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
        </CardContent>
      </Card>
    </section>
  );
}
