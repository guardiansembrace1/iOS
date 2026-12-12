"use client";
import { useState, type FormEvent } from "react";
import FormBanner from "@/components/auth/FormBanner";
import TextField from "@/components/auth/TextField";
import { PRIMARY } from "@/components/serve/styles";
import TextArea from "@/components/TextArea";
import { fromLocalInput, toLocalInput } from "@/lib/dates";
import { saveOpportunity, type Opportunity } from "@/lib/opportunities";

interface OpportunityFormProps {
  /** The one to edit. Leave out to post a new one. */
  opportunity?: Opportunity;
  onSaved: () => void;
}

export default function OpportunityForm({ opportunity, onSaved }: OpportunityFormProps) {
  const [title, setTitle] = useState(opportunity?.title ?? "");
  const [description, setDescription] = useState(opportunity?.description ?? "");
  const [location, setLocation] = useState(opportunity?.location ?? "");
  const [starts, setStarts] = useState(toLocalInput(opportunity?.starts_at ?? null));
  const [ends, setEnds] = useState(toLocalInput(opportunity?.ends_at ?? null));
  const [places, setPlaces] = useState(opportunity?.slots_available?.toString() ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Local date-time values sort as text.
  const endsError = ends && starts && ends <= starts ? "This must be after the start." : undefined;
  const placesError =
    places && !/^[1-9]\d{0,3}$/.test(places) ? "Use a whole number, or leave it empty." : undefined;
  const ready = title.trim() && starts && !endsError && !placesError;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await saveOpportunity(
        {
          title: title.trim(),
          description: description.trim() || null,
          location: location.trim() || null,
          starts_at: fromLocalInput(starts),
          ends_at: fromLocalInput(ends),
          slots_available: places ? Number(places) : null,
        },
        opportunity?.id
      );
      onSaved();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <TextField
        label="Title"
        value={title}
        onChange={setTitle}
        placeholder="Food drive"
        disabled={busy}
      />
      <TextArea
        label="What volunteers will do (optional)"
        value={description}
        onChange={setDescription}
        maxLength={2000}
        disabled={busy}
      />
      <TextField label="Where (optional)" value={location} onChange={setLocation} disabled={busy} />
      <TextField
        label="Starts"
        type="datetime-local"
        value={starts}
        onChange={setStarts}
        disabled={busy}
      />
      <TextField
        label="Ends (optional)"
        type="datetime-local"
        value={ends}
        onChange={setEnds}
        error={endsError}
        disabled={busy}
      />
      <TextField
        label="People needed (optional)"
        inputMode="numeric"
        value={places}
        onChange={setPlaces}
        error={placesError}
        hint="Sign-up closes when this many have joined."
        disabled={busy}
      />
      {error && <FormBanner tone="error">{error}</FormBanner>}
      <button type="submit" disabled={busy || !ready} className={`${PRIMARY} w-full`}>
        {busy ? "Saving…" : opportunity ? "Save changes" : "Post opportunity"}
      </button>
    </form>
  );
}
