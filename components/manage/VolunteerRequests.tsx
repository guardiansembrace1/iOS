"use client";
import { useEffect, useState } from "react";
import FormBanner from "@/components/auth/FormBanner";
import InviteOutcome from "@/components/manage/InviteOutcome";
import {
  declineRequest,
  inviteVolunteer,
  listPendingRequests,
  type InviteResult,
  type VolunteerRequest,
} from "@/lib/volunteers";

/** Applications waiting for a decision. */
export default function VolunteerRequests({ onApproved }: { onApproved: () => void }) {
  const [requests, setRequests] = useState<VolunteerRequest[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    listPendingRequests()
      .then((found) => active && setRequests(found))
      .catch((e: Error) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, []);

  if (error) return <FormBanner tone="error">{error}</FormBanner>;
  if (!requests) {
    return <div className="h-24 animate-pulse rounded-2xl bg-[var(--color-card-muted)]" />;
  }
  if (requests.length === 0) {
    return <p className="text-sm text-[var(--color-ink-muted)]">No applications waiting.</p>;
  }
  return (
    <ul className="space-y-3">
      {requests.map((request) => (
        <RequestCard key={request.id} request={request} onApproved={onApproved} />
      ))}
    </ul>
  );
}

type Decision =
  | { status: "open" }
  | { status: "busy" }
  | { status: "approved"; result: InviteResult }
  | { status: "declined" };

const button =
  "min-h-11 flex-1 rounded-xl text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--color-gold-dark)] disabled:opacity-60";

function RequestCard({
  request,
  onApproved,
}: {
  request: VolunteerRequest;
  onApproved: () => void;
}) {
  const [decision, setDecision] = useState<Decision>({ status: "open" });
  const [error, setError] = useState("");
  const { id, full_name, email, phone, reason, availability, created_at } = request;

  async function decide(run: () => Promise<Decision>) {
    setError("");
    setDecision({ status: "busy" });
    try {
      setDecision(await run());
    } catch (e) {
      setError((e as Error).message);
      setDecision({ status: "open" });
    }
  }

  const approve = () =>
    decide(async () => {
      const result = await inviteVolunteer({ full_name, email, request_id: id });
      onApproved();
      return { status: "approved", result };
    });

  const decline = () =>
    decide(async () => {
      await declineRequest(id);
      return { status: "declined" };
    });

  return (
    <li className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-sm">
      <h3 className="text-sm font-semibold text-[var(--color-ink)]">{full_name}</h3>
      <p className="break-words text-xs text-[var(--color-ink-muted)]">
        {email}
        {phone && ` · ${phone}`} · {new Date(created_at).toLocaleDateString()}
      </p>
      <dl className="my-3 space-y-2 text-sm text-[var(--color-ink)]">
        <div>
          <dt className="text-xs font-semibold text-[var(--color-ink-muted)]">Why</dt>
          <dd className="whitespace-pre-line break-words">{reason}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold text-[var(--color-ink-muted)]">Available</dt>
          <dd className="whitespace-pre-line break-words">{availability}</dd>
        </div>
      </dl>

      {error && (
        <div className="mb-3">
          <FormBanner tone="error">{error}</FormBanner>
        </div>
      )}
      {decision.status === "approved" && (
        <InviteOutcome name={full_name} result={decision.result} />
      )}
      {decision.status === "declined" && (
        <p role="status" className="text-sm text-[var(--color-ink-muted)]">
          Declined. They have not been told, so you may want to write to them.
        </p>
      )}
      {(decision.status === "open" || decision.status === "busy") && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={approve}
            disabled={decision.status === "busy"}
            className={`${button} bg-[var(--color-gold)] text-white`}
          >
            {decision.status === "busy" ? "Working…" : "Approve"}
          </button>
          <button
            type="button"
            onClick={decline}
            disabled={decision.status === "busy"}
            className={`${button} border border-[var(--color-border)] text-[var(--color-ink)]`}
          >
            Decline
          </button>
        </div>
      )}
    </li>
  );
}
