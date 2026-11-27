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

/** An edit: everything except the logo and position. */
export type SponsorUpdate = SponsorFields & { id: string };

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
