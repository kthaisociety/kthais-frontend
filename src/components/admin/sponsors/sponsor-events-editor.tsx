"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { ExternalLink, ImagePlus, Link2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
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
  lumaEventLink,
  sponsorEventPhotoUrl,
  useAddSponsorEventPhoto,
  useDeleteSponsorEventPhoto,
  useLinkSponsorEvent,
  useLumaEvents,
  useSponsorActivity,
  useUnlinkSponsorEvent,
  useUpdateSponsorEvent,
  SPONSOR_EVENT_DESCRIPTION_MAX_LENGTH,
  SPONSOR_EVENT_MAX_PHOTOS,
  SPONSOR_EVENT_PHOTO_MAX_BYTES,
  SPONSOR_EVENT_PHOTO_TYPES,
  type LumaListedEvent,
  type Sponsor,
  type SponsorEvent,
} from "@/hooks/sponsors";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** A description box with a character counter, used when adding and editing events. */
function DescriptionField({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <>
      <Textarea
        id={id}
        value={value}
        onChange={(e: ChangeEvent<HTMLTextAreaElement>) => onChange(e.target.value)}
        maxLength={SPONSOR_EVENT_DESCRIPTION_MAX_LENGTH}
        rows={3}
        placeholder="What happened, and what the sponsor did. Shown on the event's slide."
      />
      <p className="text-right text-xs text-muted-foreground tabular-nums">
        {value.length}/{SPONSOR_EVENT_DESCRIPTION_MAX_LENGTH}
      </p>
    </>
  );
}

function ManualEventForm({
  sponsorId,
  onDone,
  canCancel,
}: {
  sponsorId: string;
  onDone: () => void;
  canCancel: boolean;
}) {
  const { mutate: linkEvent, isPending } = useLinkSponsorEvent(sponsorId);
  const [name, setName] = useState("");
  const [start, setStart] = useState("");
  const [url, setUrl] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [description, setDescription] = useState("");

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    // Can't reach the sponsor form (see SponsorForm's children), but be sure.
    event.preventDefault();
    event.stopPropagation();
    linkEvent(
      {
        // Only has to be unique per sponsor.
        lumaEventId: `manual-${crypto.randomUUID()}`,
        name: name.trim(),
        startAt: new Date(start).toISOString(),
        coverUrl: coverUrl.trim(),
        url: url.trim(),
        description: description.trim(),
      },
      {
        onSuccess: () => {
          setName("");
          setStart("");
          setDescription("");
          setUrl("");
          setCoverUrl("");
          onDone();
        },
      },
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="manual-event-name">
            Event name <span className="text-destructive">*</span>
          </Label>
          <Input
            id="manual-event-name"
            value={name}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setName(e.target.value)}
            maxLength={200}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="manual-event-start">
            Date and time <span className="text-destructive">*</span>
          </Label>
          <Input
            id="manual-event-start"
            type="datetime-local"
            value={start}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setStart(e.target.value)}
            required
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="manual-event-url">Event link</Label>
        <Input
          id="manual-event-url"
          type="url"
          value={url}
          onChange={(e: ChangeEvent<HTMLInputElement>) => setUrl(e.target.value)}
          placeholder="https://lu.ma/..."
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="manual-event-cover">Cover image URL</Label>
        <Input
          id="manual-event-cover"
          type="url"
          value={coverUrl}
          onChange={(e: ChangeEvent<HTMLInputElement>) => setCoverUrl(e.target.value)}
          placeholder="Optional. Or add photos once it's linked."
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="manual-event-description">Description</Label>
        <DescriptionField id="manual-event-description" value={description} onChange={setDescription} />
      </div>
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={isPending}>
          {isPending ? "Linking..." : "Link event"}
        </Button>
        {canCancel && (
          <Button type="button" size="sm" variant="ghost" onClick={onDone}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}

/** Links an event from Luma, or typed in by hand when Luma is unavailable or lacks it. */
function LinkEventForm({ sponsorId, linked }: { sponsorId: string; linked: SponsorEvent[] }) {
  const { data: lumaEvents, isLoading, isError } = useLumaEvents();
  const { mutate: linkEvent, isPending } = useLinkSponsorEvent(sponsorId);
  const [selected, setSelected] = useState("");
  const [manualOpen, setManualOpen] = useState(false);

  const linkedIds = new Set(linked.map((e) => e.lumaEventId));
  const choices = (lumaEvents ?? [])
    .filter((e) => !linkedIds.has(e.api_id))
    .sort((a, b) => b.start_at.localeCompare(a.start_at));
  const lumaAvailable = !isLoading && !isError;
  const showManual = manualOpen || isError;

  const linkLumaEvent = (event: LumaListedEvent) => {
    linkEvent(
      {
        lumaEventId: event.api_id,
        name: event.name,
        startAt: event.start_at,
        coverUrl: event.cover_url ?? "",
        url: lumaEventLink(event.url),
        // Cut to what the backend accepts.
        description: (event.description ?? "").trim().slice(0, SPONSOR_EVENT_DESCRIPTION_MAX_LENGTH),
      },
      { onSuccess: () => setSelected("") },
    );
  };

  return (
    <div className="space-y-3 rounded-md border p-3">
      {isLoading && <p className="text-sm text-muted-foreground">Loading Luma events...</p>}

      {lumaAvailable && (
        <div className="space-y-2">
          <Label htmlFor="sponsor-link-event">Link a Luma event</Label>
          <div className="flex gap-2">
            <NativeSelect
              id="sponsor-link-event"
              className="w-full min-w-0"
              value={selected}
              onChange={(e: ChangeEvent<HTMLSelectElement>) => setSelected(e.target.value)}
            >
              <NativeSelectOption value="">
                {choices.length ? "Choose an event..." : "No other events on Luma"}
              </NativeSelectOption>
              {choices.map((event) => (
                <NativeSelectOption key={event.api_id} value={event.api_id}>
                  {event.name} · {formatDate(event.start_at)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <Button
              type="button"
              disabled={!selected || isPending}
              onClick={() => {
                const event = choices.find((e) => e.api_id === selected);
                if (event) linkLumaEvent(event);
              }}
            >
              <Link2 className="h-4 w-4" />
              Link
            </Button>
          </div>
        </div>
      )}

      {isError && (
        <p className="text-xs text-muted-foreground">
          The Luma event list isn&apos;t available here, so enter the event by hand.
        </p>
      )}

      {showManual ? (
        <ManualEventForm sponsorId={sponsorId} onDone={() => setManualOpen(false)} canCancel={!isError} />
      ) : (
        <button
          type="button"
          className="text-xs font-medium text-primary hover:underline"
          onClick={() => setManualOpen(true)}
        >
          Event not on Luma? Enter it by hand
        </button>
      )}
    </div>
  );
}

/** Edits a linked event's description, saved with its own button. */
function EventDescriptionEditor({ sponsorId, event }: { sponsorId: string; event: SponsorEvent }) {
  const { mutate: save, isPending } = useUpdateSponsorEvent(sponsorId);
  const [description, setDescription] = useState(event.description);
  const changed = description.trim() !== event.description;
  const id = `event-description-${event.id}`;

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs">
        Description
      </Label>
      <DescriptionField id={id} value={description} onChange={setDescription} />
      {changed && (
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            disabled={isPending}
            onClick={() => save({ eventId: event.id, description: description.trim() })}
          >
            {isPending ? "Saving..." : "Save description"}
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setDescription(event.description)}>
            Undo
          </Button>
        </div>
      )}
    </div>
  );
}

function LinkedEvent({ sponsor, event }: { sponsor: Sponsor; event: SponsorEvent }) {
  const { mutate: unlink, isPending: isUnlinking } = useUnlinkSponsorEvent(sponsor.id);
  const { mutateAsync: addPhoto } = useAddSponsorEventPhoto(sponsor.id);
  const { mutate: deletePhoto, isPending: isDeletingPhoto } = useDeleteSponsorEventPhoto(sponsor.id);
  const [uploading, setUploading] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const upcoming = new Date(event.startAt) >= new Date();
  const room = SPONSOR_EVENT_MAX_PHOTOS - event.photos.length;

  // One at a time, skipping files the backend would refuse.
  const uploadPhotos = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = Array.from(files);
    const valid = list.filter(
      (f) => SPONSOR_EVENT_PHOTO_TYPES.includes(f.type) && f.size <= SPONSOR_EVENT_PHOTO_MAX_BYTES,
    );
    if (valid.length < list.length) {
      toast.error("Photos must be PNG, JPEG or WebP, up to 5 MB each. Others were skipped.");
    }
    const batch = valid.slice(0, room);
    if (valid.length > room) {
      toast.error(`An event can have at most ${SPONSOR_EVENT_MAX_PHOTOS} photos. Only the first ${room} were added.`);
    }

    setUploading(batch.length);
    let added = 0;
    for (const file of batch) {
      try {
        await addPhoto({ eventId: event.id, file });
        added += 1;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : `Failed to upload ${file.name}`);
      }
      setUploading((n) => n - 1);
    }
    if (added > 0) toast.success(added === 1 ? "Photo added" : `${added} photos added`);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="space-y-3 rounded-md border p-3">
      <div className="flex items-start gap-3">
        <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded bg-muted">
          {event.coverUrl && (
            <Image src={event.coverUrl} alt="" fill sizes="80px" className="object-cover" unoptimized />
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="flex flex-wrap items-center gap-2 font-medium leading-tight">
            {event.name}
            {upcoming && <Badge variant="secondary">Upcoming</Badge>}
          </p>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            {formatDate(event.startAt)}
            {event.url && (
              <a
                href={event.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:underline"
              >
                Event page <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </p>
        </div>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button type="button" variant="ghost" size="sm" disabled={isUnlinking}>
              Unlink
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Unlink {event.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                It will no longer show on {sponsor.name}&apos;s card.
                {event.photos.length > 0 &&
                  ` Its ${event.photos.length === 1 ? "photo" : `${event.photos.length} photos`} will be deleted too.`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => unlink(event.id)}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Unlink event
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <EventDescriptionEditor sponsorId={sponsor.id} event={event} />

      <div className="flex flex-wrap gap-2">
        {event.photos.map((photo, index) => (
          <div key={photo.id} className="relative">
            <Image
              src={sponsorEventPhotoUrl(sponsor.id, event.id, photo.id)}
              alt={`Photo ${index + 1} from ${event.name}`}
              width={64}
              height={64}
              className="h-16 w-16 rounded object-cover"
              unoptimized
            />
            <Button
              type="button"
              variant="secondary"
              size="icon"
              className="absolute -right-2 -top-2 h-6 w-6 rounded-full shadow"
              disabled={isDeletingPhoto}
              onClick={() => deletePhoto({ eventId: event.id, photoId: photo.id })}
              aria-label={`Remove photo ${index + 1}`}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        ))}
        {room > 0 && (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading > 0}
            className="flex h-16 w-16 flex-col items-center justify-center gap-1 rounded border border-dashed text-[10px] text-muted-foreground transition-colors hover:bg-secondary/40 disabled:opacity-60"
          >
            <ImagePlus className="h-4 w-4" />
            {uploading > 0 ? `${uploading} left` : "Add photos"}
          </button>
        )}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={SPONSOR_EVENT_PHOTO_TYPES.join(",")}
          className="hidden"
          onChange={(e: ChangeEvent<HTMLInputElement>) => uploadPhotos(e.target.files)}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        {event.photos.length
          ? `${event.photos.length} of ${SPONSOR_EVENT_MAX_PHOTOS} photos, shown on the card after the Luma cover.`
          : "No photos yet. The card shows the Luma cover, or the logo without one."}
      </p>
    </div>
  );
}

/** The sponsor's linked events. Unlike the form around it, changes save right away. */
export function SponsorEventsEditor({ sponsor }: { sponsor: Sponsor }) {
  const { data: activity, isLoading, isError } = useSponsorActivity(sponsor.id);
  const events = activity?.events ?? [];

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h3 className="text-base font-semibold">Events</h3>
        <p className="text-sm text-muted-foreground">
          Events {sponsor.name} took part in, shown on its card with the Luma
          cover image and any photos you add. Changes here save right away.
        </p>
      </div>

      <LinkEventForm sponsorId={sponsor.id} linked={events} />

      {isLoading && <p className="text-sm text-muted-foreground">Loading events...</p>}
      {isError && <p className="text-sm text-destructive">Failed to load events.</p>}
      {activity && events.length === 0 && (
        <p className="rounded-md border p-4 text-center text-sm text-muted-foreground">
          No events linked yet.
        </p>
      )}
      {events.length > 0 && (
        <ul className="space-y-3">
          {events.map((event) => (
            <li key={event.id}>
              <LinkedEvent sponsor={sponsor} event={event} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
