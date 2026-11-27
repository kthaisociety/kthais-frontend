"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from "react";
import Image from "next/image";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import {
  useCreateSponsor,
  useSponsors,
  useUpdateSponsor,
  sponsorLogoUrl,
  SPONSOR_DESCRIPTION_MAX_LENGTH,
  SPONSOR_LOGO_MAX_BYTES,
  SPONSOR_LOGO_TYPES,
  SPONSOR_TIER_LABELS,
  SPONSOR_TIER_LIMITS,
  SPONSOR_TIERS,
  type Sponsor,
  type SponsorTier,
} from "@/hooks/sponsors";
import { useCompanies } from "@/hooks/companies";

/** The company whose open jobs show on the sponsor's card. */
function CompanyPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (companyId: string) => void;
}) {
  const { companies, isLoading } = useCompanies();
  const sorted = [...companies].sort((a, b) => a.name.localeCompare(b.name));
  // Keep showing a linked company that's since been removed, so the link
  // isn't silently dropped.
  const missing = value !== "" && !isLoading && !companies.some((c) => c.id === value);

  return (
    <div className="space-y-2">
      <Label htmlFor="sponsor-company">Company for job posts</Label>
      <NativeSelect
        id="sponsor-company"
        className="w-full"
        value={value}
        disabled={isLoading}
        onChange={(e: ChangeEvent<HTMLSelectElement>) => onChange(e.target.value)}
      >
        <NativeSelectOption value="">{isLoading ? "Loading companies..." : "None"}</NativeSelectOption>
        {missing && <NativeSelectOption value={value}>Unknown company</NativeSelectOption>}
        {sorted.map((company) => (
          <NativeSelectOption key={company.id} value={company.id}>
            {company.name}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <p className="text-xs text-muted-foreground">
        Optional. The company&apos;s open jobs (from Companies and Jobs in the
        admin) show on the sponsor&apos;s card.
      </p>
    </div>
  );
}

/** Adds a sponsor, or edits `sponsor` (everything but the logo). */
export function SponsorForm({
  sponsor,
  onClose,
  children,
}: {
  sponsor?: Sponsor;
  onClose?: () => void;
  /**
   * Shown between the fields and the buttons, outside the <form> so it can
   * hold forms of its own. The buttons reach the form through its id.
   */
  children?: ReactNode;
}) {
  const isEdit = !!sponsor;
  const formId = useId();
  const { data: sponsors } = useSponsors();
  const { mutateAsync: createSponsor, isPending: isCreating } = useCreateSponsor();
  const { mutateAsync: updateSponsor, isPending: isUpdating } = useUpdateSponsor();
  const isPending = isCreating || isUpdating;

  const [name, setName] = useState(sponsor?.name ?? "");
  const [websiteUrl, setWebsiteUrl] = useState(sponsor?.websiteUrl ?? "");
  const [description, setDescription] = useState(sponsor?.description ?? "");
  const [tier, setTier] = useState<SponsorTier>(sponsor?.tier ?? "sponsor");
  const [showInColour, setShowInColour] = useState(sponsor?.showInColour ?? false);
  const [companyId, setCompanyId] = useState(sponsor?.companyId ?? "");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [logoError, setLogoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Full tiers, not counting the sponsor being edited, can't be picked. The backend checks too.
  const isTierFull = (t: SponsorTier) => {
    const limit = SPONSOR_TIER_LIMITS[t];
    if (limit === undefined || !sponsors) return false;
    return sponsors.filter((s) => s.tier === t && s.id !== sponsor?.id).length >= limit;
  };

  // Object URLs hold the file in memory until revoked.
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const clearLogo = () => {
    setLogoFile(null);
    setPreviewUrl("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const selectLogo = (file: File | null | undefined) => {
    if (!file) return;
    // A rejected file also drops the previous one, so the preview matches the error.
    if (!SPONSOR_LOGO_TYPES.includes(file.type)) {
      clearLogo();
      setLogoError("Logo must be a PNG, JPEG, WebP or SVG image.");
      return;
    }
    if (file.size > SPONSOR_LOGO_MAX_BYTES) {
      clearLogo();
      setLogoError("Logo must be at most 2 MB.");
      return;
    }
    setLogoError(null);
    setLogoFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleDrop = (event: DragEvent<HTMLButtonElement>) => {
    event.preventDefault();
    selectLogo(event.dataTransfer.files?.[0]);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fields = {
      name: name.trim(),
      websiteUrl: websiteUrl.trim(),
      description: description.trim(),
      tier,
      showInColour,
    };

    try {
      if (sponsor) {
        await updateSponsor({ id: sponsor.id, companyId, ...fields });
      } else {
        if (!logoFile) {
          setLogoError("Upload a logo image.");
          return;
        }
        await createSponsor({ ...fields, logoFile });
      }
      onClose?.();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Something went wrong. Please try again.",
      );
    }
  };

  return (
    <div className="space-y-8">
      <form id={formId} onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="sponsor-name">
            Sponsor name <span className="text-destructive ml-0.5">*</span>
          </Label>
          <Input
            id="sponsor-name"
            value={name}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setName(e.target.value)}
            placeholder="Dokploy"
            maxLength={100}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="sponsor-tier">
            Tier <span className="text-destructive ml-0.5">*</span>
          </Label>
          <NativeSelect
            id="sponsor-tier"
            className="w-full"
            value={tier}
            onChange={(e: ChangeEvent<HTMLSelectElement>) => setTier(e.target.value as SponsorTier)}
          >
            {SPONSOR_TIERS.map((t) => {
              const full = isTierFull(t);
              return (
                <NativeSelectOption key={t} value={t} disabled={full}>
                  {SPONSOR_TIER_LABELS[t]}
                  {full ? " (full)" : ""}
                </NativeSelectOption>
              );
            })}
          </NativeSelect>
          <p className="text-xs text-muted-foreground">
            Decides the section and size on the partners page. There can be one
            main partner and up to three partners; to change who holds a full
            tier, move the current one to another tier first.
          </p>
        </div>

        {sponsor ? (
          <div className="space-y-2">
            <Label>Logo</Label>
            <Image
              src={sponsorLogoUrl(sponsor)}
              alt={`${sponsor.name} logo`}
              width={96}
              height={64}
              className="h-16 w-24 rounded-md object-contain border bg-white p-1"
              unoptimized
            />
            <p className="text-xs text-muted-foreground">
              To change the logo, remove the sponsor and add it again.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="sponsor-logo">
              Logo <span className="text-destructive ml-0.5">*</span>
            </Label>
            {/* A real button so the picker can be opened with the keyboard. */}
            <button
              type="button"
              className="w-full rounded-md border border-dashed border-input p-4 text-left text-sm text-muted-foreground cursor-pointer hover:bg-secondary/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(event) => event.preventDefault()}
              onDrop={handleDrop}
            >
              Drag and drop a logo here, or click to upload.
            </button>
            <Input
              ref={fileInputRef}
              id="sponsor-logo"
              type="file"
              accept={SPONSOR_LOGO_TYPES.join(",")}
              onChange={(e: ChangeEvent<HTMLInputElement>) => selectLogo(e.target.files?.[0])}
              className="hidden"
            />
            {previewUrl ? (
              <div className="flex items-center gap-3 mt-2">
                <div className="relative">
                  <Image
                    src={previewUrl}
                    alt={`${name || "Sponsor"} logo preview`}
                    width={96}
                    height={64}
                    className="h-16 w-24 rounded-md object-contain border bg-white p-1"
                    unoptimized
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    className="absolute -right-2 -top-2 h-6 w-6 rounded-full text-xs shadow"
                    onClick={clearLogo}
                    aria-label="Remove logo"
                  >
                    ✕
                  </Button>
                </div>
              </div>
            ) : null}
            {logoError ? (
              <p className="text-xs text-destructive">{logoError}</p>
            ) : (
              <p className="text-xs text-muted-foreground mt-1">
                PNG, JPEG, WebP or SVG, up to 2 MB. SVG looks sharpest.
              </p>
            )}
          </div>
        )}

        {tier === "supporter" && (
          <div className="flex items-start gap-3 rounded-md border p-3">
            <Checkbox
              id="sponsor-show-in-colour"
              checked={showInColour}
              onCheckedChange={(checked) => setShowInColour(checked === true)}
              className="mt-0.5"
            />
            <div className="space-y-1">
              <Label htmlFor="sponsor-show-in-colour">Show logo in colour</Label>
              <p className="text-xs text-muted-foreground">
                Supporter logos are shown in a single colour by default. Tick this
                for a logo that doesn&apos;t work that way, for example one with a
                solid background.
              </p>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="sponsor-website">Website URL</Label>
          <Input
            id="sponsor-website"
            type="url"
            value={websiteUrl}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setWebsiteUrl(e.target.value)}
            placeholder="https://dokploy.com"
          />
          <p className="text-xs text-muted-foreground">
            Optional. Linked from the sponsor&apos;s card on the partners page.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="sponsor-description">Description</Label>
          <Textarea
            id="sponsor-description"
            value={description}
            onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setDescription(e.target.value)}
            placeholder="What the sponsor does and how they support KTH AI Society."
            maxLength={SPONSOR_DESCRIPTION_MAX_LENGTH}
            rows={4}
          />
          <p className="flex justify-between gap-4 text-xs text-muted-foreground">
            <span>
              Optional. Shown on the cards of main partners, partners and sponsors.
            </span>
            <span className="shrink-0 tabular-nums">
              {description.length}/{SPONSOR_DESCRIPTION_MAX_LENGTH}
            </span>
          </p>
        </div>

        {sponsor && <CompanyPicker value={companyId} onChange={setCompanyId} />}
      </form>

      {children}

      <div className="flex flex-wrap items-center gap-3 pt-4 border-t">
        {onClose && (
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
        )}
        <Button type="submit" form={formId} disabled={isPending}>
          {isEdit
            ? isPending ? "Saving..." : "Save changes"
            : isPending ? "Adding..." : "Add sponsor"}
        </Button>
      </div>
    </div>
  );
}
