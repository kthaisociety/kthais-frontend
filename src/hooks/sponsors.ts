import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { API_URL } from "@/config";

/** Partnership level, highest first. Mirrors models.SponsorTier. */
export type SponsorTier = "main_partner" | "partner" | "sponsor" | "supporter";

/** Every tier, in the order they appear on the page and in the admin. */
export const SPONSOR_TIERS: SponsorTier[] = ["main_partner", "partner", "sponsor", "supporter"];

export const SPONSOR_TIER_LABELS: Record<SponsorTier, string> = {
  main_partner: "Main partner",
  partner: "Partner",
  sponsor: "Sponsor",
  supporter: "Supporter",
};

export const SPONSOR_TIER_PLURALS: Record<SponsorTier, string> = {
  main_partner: "Main partner",
  partner: "Partners",
  sponsor: "Sponsors",
  supporter: "Supporters",
};

/** How many sponsors a tier may hold. Mirrors models.SponsorTierLimits; unlisted tiers are unlimited. */
export const SPONSOR_TIER_LIMITS: Partial<Record<SponsorTier, number>> = {
  main_partner: 1,
  partner: 3,
};

export type Sponsor = {
  id: string;
  name: string;
  websiteUrl: string;
  /** Short text about the sponsor; empty when none was written. */
  description: string;
  tier: SponsorTier;
  /** Supporters only: keep the logo's own colours instead of one colour. */
  showInColour: boolean;
  logo: string;
  sortOrder: number;
  /** The company whose open jobs show on the sponsor's card. */
  companyId: string | null;
  /** An upcoming linked event, or an open job from the linked company. */
  newActivity: boolean;
  /** Upcoming events plus open jobs. */
  newActivityCount: number;
  eventCount: number;
  openJobCount: number;
};

/** The fields the add and edit forms share. */
export type SponsorFields = {
  name: string;
  websiteUrl: string;
  description: string;
  tier: SponsorTier;
  showInColour: boolean;
};

/** A new sponsor, added at the end of the list. */
export type SponsorInput = SponsorFields & { logoFile: File };

/** An edit: everything except the logo and position. companyId "" unlinks. */
export type SponsorUpdate = SponsorFields & { id: string; companyId: string };

// Mirror the backend's checks in sponsor_handler.go.
export const SPONSOR_LOGO_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
];
export const SPONSOR_LOGO_MAX_BYTES = 2 * 1024 * 1024;
export const SPONSOR_DESCRIPTION_MAX_LENGTH = 600;

export function sponsorLogoUrl(sponsor: Pick<Sponsor, "id">) {
  return `${API_URL}/sponsors/${sponsor.id}/logo`;
}

async function errorMessage(res: Response, fallback: string) {
  const data = (await res.json().catch(() => null)) as { error?: string } | null;
  return data?.error || fallback;
}

export function useSponsors() {
  return useQuery<Sponsor[]>({
    queryKey: ["sponsors"],
    queryFn: async () => {
      const res = await fetch(`${API_URL}/sponsors`);
      if (!res.ok) throw new Error("Failed to fetch sponsors");
      return res.json();
    },
  });
}

export function useCreateSponsor() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: SponsorInput) => {
      const formData = new FormData();
      formData.append("name", input.name);
      formData.append("websiteUrl", input.websiteUrl);
      formData.append("description", input.description);
      formData.append("tier", input.tier);
      formData.append("showInColour", String(input.showInColour));
      formData.append("logo", input.logoFile);

      const res = await fetch(`${API_URL}/admin/sponsors`, {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      if (!res.ok) throw new Error(await errorMessage(res, "Failed to add sponsor"));
      return res.json();
    },
    onSuccess: () => {
      toast.success("Sponsor added");
      queryClient.invalidateQueries({ queryKey: ["sponsors"] });
    },
  });
}

export function useUpdateSponsor() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...fields }: SponsorUpdate) => {
      const res = await fetch(`${API_URL}/admin/sponsors/${encodeURIComponent(id)}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      });
      if (!res.ok) throw new Error(await errorMessage(res, "Failed to save sponsor"));
      return res.json();
    },
    onSuccess: () => {
      toast.success("Sponsor saved");
      queryClient.invalidateQueries({ queryKey: ["sponsors"] });
    },
  });
}

// Saves every sponsor's position. 409 if someone added or removed one meanwhile.
export function useReorderSponsors() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      const res = await fetch(`${API_URL}/admin/sponsors/order`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      if (!res.ok) throw new Error(await errorMessage(res, "Failed to save sponsor order"));
      return res.json();
    },
    // Wait for the refetch so the list doesn't flash back to the old order.
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["sponsors"] });
      toast.success("Sponsor order saved");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to save sponsor order");
      queryClient.invalidateQueries({ queryKey: ["sponsors"] });
    },
  });
}

export function useDeleteSponsor() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`${API_URL}/admin/sponsors/${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error(await errorMessage(res, "Failed to remove sponsor"));
      return res.json();
    },
    onSuccess: () => {
      toast.success("Sponsor removed");
      queryClient.invalidateQueries({ queryKey: ["sponsors"] });
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to remove sponsor");
    },
  });
}

// ---- Activity: linked events, their photos, and the linked company's jobs ----

export type SponsorEventPhoto = { id: string };

/** A Luma event linked to a sponsor, with its details as they were when linked. */
export type SponsorEvent = {
  id: string;
  sponsorId: string;
  /** Luma's event api_id, or "manual-..." for an event entered by hand. */
  lumaEventId: string;
  name: string;
  startAt: string;
  coverUrl: string;
  /** The event's page on Luma. */
  url: string;
  /** Luma's when linked; editable in the admin. */
  description: string;
  photos: SponsorEventPhoto[];
};

export type SponsorJob = {
  id: string;
  title: string;
  jobType: string;
  location: string;
  endDate: string;
  createdAt: string;
};

/** Events come upcoming first (soonest first), then past (most recent first); jobs are open ones, newest first. */
export type SponsorActivity = {
  events: SponsorEvent[];
  jobs: SponsorJob[];
};

/** What linking an event sends: its details from Luma, or typed in by hand. */
export type SponsorEventInput = {
  lumaEventId: string;
  name: string;
  startAt: string;
  coverUrl: string;
  url: string;
  description: string;
};

// Mirror the backend's checks in sponsor_activity_handler.go.
export const SPONSOR_EVENT_PHOTO_TYPES = ["image/png", "image/jpeg", "image/webp"];
export const SPONSOR_EVENT_PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export const SPONSOR_EVENT_MAX_PHOTOS = 10;
export const SPONSOR_EVENT_DESCRIPTION_MAX_LENGTH = 1000;

export function sponsorEventPhotoUrl(sponsorId: string, eventId: string, photoId: string) {
  return `${API_URL}/sponsors/${sponsorId}/events/${eventId}/photos/${photoId}`;
}

const activityKey = (sponsorId: string) => ["sponsors", sponsorId, "activity"];

export function useSponsorActivity(sponsorId: string | undefined) {
  return useQuery<SponsorActivity>({
    queryKey: activityKey(sponsorId ?? ""),
    enabled: !!sponsorId,
    queryFn: async () => {
      const res = await fetch(`${API_URL}/sponsors/${encodeURIComponent(sponsorId!)}/activity`);
      if (!res.ok) throw new Error("Failed to load sponsor activity");
      return res.json();
    },
  });
}

export function useLinkSponsorEvent(sponsorId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: SponsorEventInput) => {
      const res = await fetch(`${API_URL}/admin/sponsors/${encodeURIComponent(sponsorId)}/events`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) throw new Error(await errorMessage(res, "Failed to link event"));
      return res.json();
    },
    onSuccess: () => {
      toast.success("Event linked");
      // Covers the activity too, and the list's event counts.
      queryClient.invalidateQueries({ queryKey: ["sponsors"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });
}

export function useUpdateSponsorEvent(sponsorId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ eventId, description }: { eventId: string; description: string }) => {
      const res = await fetch(
        `${API_URL}/admin/sponsors/${encodeURIComponent(sponsorId)}/events/${encodeURIComponent(eventId)}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ description }),
        },
      );
      if (!res.ok) throw new Error(await errorMessage(res, "Failed to save event"));
      return res.json();
    },
    onSuccess: () => {
      toast.success("Event description saved");
      queryClient.invalidateQueries({ queryKey: activityKey(sponsorId) });
    },
    onError: (error: Error) => toast.error(error.message),
  });
}

export function useUnlinkSponsorEvent(sponsorId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (eventId: string) => {
      const res = await fetch(
        `${API_URL}/admin/sponsors/${encodeURIComponent(sponsorId)}/events/${encodeURIComponent(eventId)}`,
        { method: "DELETE", credentials: "include" },
      );
      if (!res.ok) throw new Error(await errorMessage(res, "Failed to unlink event"));
      return res.json();
    },
    onSuccess: () => {
      toast.success("Event unlinked");
      // Covers the activity too, and the list's event counts.
      queryClient.invalidateQueries({ queryKey: ["sponsors"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });
}

export function useAddSponsorEventPhoto(sponsorId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ eventId, file }: { eventId: string; file: File }) => {
      const formData = new FormData();
      formData.append("photo", file);
      const res = await fetch(
        `${API_URL}/admin/sponsors/${encodeURIComponent(sponsorId)}/events/${encodeURIComponent(eventId)}/photos`,
        { method: "POST", credentials: "include", body: formData },
      );
      if (!res.ok) throw new Error(await errorMessage(res, `Failed to upload ${file.name}`));
      return res.json();
    },
    // Photos upload one at a time; refresh after each so they appear as they finish.
    onSettled: () => queryClient.invalidateQueries({ queryKey: activityKey(sponsorId) }),
  });
}

export function useDeleteSponsorEventPhoto(sponsorId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ eventId, photoId }: { eventId: string; photoId: string }) => {
      const res = await fetch(
        `${API_URL}/admin/sponsors/${encodeURIComponent(sponsorId)}/events/${encodeURIComponent(eventId)}/photos/${encodeURIComponent(photoId)}`,
        { method: "DELETE", credentials: "include" },
      );
      if (!res.ok) throw new Error(await errorMessage(res, "Failed to remove photo"));
      return res.json();
    },
    onSuccess: () => {
      toast.success("Photo removed");
      queryClient.invalidateQueries({ queryKey: activityKey(sponsorId) });
    },
    onError: (error: Error) => toast.error(error.message),
  });
}

/** An event as the site's Luma route (src/app/api/events) returns it. */
export type LumaListedEvent = {
  api_id: string;
  name: string;
  start_at: string;
  cover_url?: string;
  url: string;
  /** Plain text, when the list includes it. */
  description?: string;
};

/** The society's Luma events, for linking. Fails without LUMA_API_KEY (e.g. locally). */
export function useLumaEvents() {
  return useQuery<LumaListedEvent[]>({
    queryKey: ["luma-events"],
    retry: false,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const res = await fetch("/api/events");
      if (!res.ok) throw new Error("Luma events are unavailable");
      const data = (await res.json()) as { events?: LumaListedEvent[] };
      return data.events ?? [];
    },
  });
}

/** Luma's url field may be a bare slug; make it a full link. */
export function lumaEventLink(url: string) {
  if (!url) return "";
  return /^https?:\/\//.test(url) ? url : `https://lu.ma/${url}`;
}
