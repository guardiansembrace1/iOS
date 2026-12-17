"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import FormBanner from "@/components/auth/FormBanner";
import TextField from "@/components/auth/TextField";
import PageHeader from "@/components/PageHeader";
import TextArea from "@/components/TextArea";
import { applyToVolunteer, type VolunteerApplication } from "@/lib/volunteers";

type Fields = VolunteerApplication & { website: string };
type Errors = Partial<Record<keyof Fields, string>>;

const EMPTY: Fields = {
  full_name: "",
  email: "",
  phone: "",
  reason: "",
  availability: "",
  website: "",
};

function validate(fields: Fields): Errors {
  const errors: Errors = {};
  if (!fields.full_name.trim()) errors.full_name = "Please enter your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim())) {
    errors.email = "Please enter a valid email address.";
  }
  if (!fields.reason.trim()) errors.reason = "Please tell us a little about why.";
  if (!fields.availability.trim()) errors.availability = "Please tell us when you are free.";
  return errors;
}

export default function VolunteerApplyPage() {
  const [fields, setFields] = useState(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [failure, setFailure] = useState("");
  const sending = status === "sending";

  const set = (name: keyof Fields) => (value: string) =>
    setFields((all) => ({ ...all, [name]: value }));

  async function submit(event: FormEvent) {
    event.preventDefault();
    setFailure("");
    const found = validate(fields);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setStatus("sending");
    try {
      await applyToVolunteer(fields);
      setStatus("sent");
    } catch (error) {
      setFailure((error as Error).message);
      setStatus("idle");
    }
  }

  if (status === "sent") {
    return (
      <div
        role="status"
        className="flex min-h-full flex-col items-center justify-center px-6 text-center"
      >
        <CheckCircle2 size={40} color="var(--color-success)" className="mb-3" aria-hidden />
        <h1 className="mb-2 font-[family-name:var(--font-heading)] text-xl text-[var(--color-ink)]">
          Thank you!
        </h1>
        <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
          We have your application and our team will review it. If you are approved, we will send
          you a link to set up your volunteer account.
        </p>
      </div>
    );
  }

  return (
    <div className="p-5 pb-10">
      <PageHeader
        title="Volunteer with us"
        subtitle="Tell us a bit about yourself. No account needed."
        back={{ href: "/mission", label: "Mission" }}
      />

      <form onSubmit={submit} className="space-y-4" noValidate>
        <TextField
          label="Full name"
          value={fields.full_name}
          onChange={set("full_name")}
          autoComplete="name"
          error={errors.full_name}
          disabled={sending}
        />
        <TextField
          label="Email"
          type="email"
          inputMode="email"
          value={fields.email}
          onChange={set("email")}
          placeholder="you@example.com"
          autoComplete="email"
          error={errors.email}
          disabled={sending}
        />
        <TextField
          label="Phone (optional)"
          type="tel"
          inputMode="tel"
          value={fields.phone}
          onChange={set("phone")}
          autoComplete="tel"
          disabled={sending}
        />
        <TextArea
          label="Why do you want to volunteer?"
          value={fields.reason}
          onChange={set("reason")}
          maxLength={2000}
          error={errors.reason}
          disabled={sending}
        />
        <TextArea
          label="When are you available?"
          value={fields.availability}
          onChange={set("availability")}
          maxLength={500}
          error={errors.availability}
          disabled={sending}
        />

        {/* A trap for bots, hidden from everyone else. */}
        <input
          type="text"
          name="website"
          value={fields.website}
          onChange={(e) => set("website")(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden
          className="absolute -left-[9999px] h-px w-px opacity-0"
        />

        {failure && <FormBanner tone="error">{failure}</FormBanner>}
        <button
          type="submit"
          disabled={sending}
          className="min-h-12 w-full rounded-xl bg-[var(--color-gold)] text-sm font-semibold text-white shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--color-gold-dark)] disabled:opacity-60"
        >
          {sending ? "Sending…" : "Send application"}
        </button>
        <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
          Only our team sees your details, and we use them only to reply to you about volunteering.{" "}
          <Link href="/privacy" className="font-semibold text-[var(--color-gold-dark)] underline">
            Privacy
          </Link>
        </p>
      </form>
    </div>
  );
}
