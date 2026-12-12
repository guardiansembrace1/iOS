"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import FormBanner from "@/components/auth/FormBanner";
import BottomSheet from "@/components/BottomSheet";
import PageHeader from "@/components/PageHeader";
import OpportunityCard from "@/components/serve/OpportunityCard";
import OpportunityForm from "@/components/serve/OpportunityForm";
import { PRIMARY } from "@/components/serve/styles";
import { listOpportunities, type Opportunity } from "@/lib/opportunities";
import { hasRole } from "@/lib/roles";
import { useProfile } from "@/lib/useProfile";

/** Admins post opportunities here and volunteers take them. */
export default function ServePage() {
  const { role, loading } = useProfile();

  return (
    <div className="p-5 pb-10">
      <PageHeader
        title="Serve"
        subtitle="Choose where you would like to help."
        back={{ href: "/profile", label: "Profile" }}
      />
      {loading ? (
        <Loading />
      ) : hasRole(role, "volunteer") ? (
        <Opportunities canManage={hasRole(role, "admin")} />
      ) : (
        <p className="text-sm text-[var(--color-ink-muted)]">
          This page is for volunteers.{" "}
          <Link
            href="/volunteer-apply"
            className="font-semibold text-[var(--color-gold-dark)] underline"
          >
            Apply to volunteer
          </Link>
        </p>
      )}
    </div>
  );
}

function Loading() {
  return (
    <div className="animate-pulse space-y-3">
      <div className="h-40 rounded-2xl bg-[var(--color-card-muted)]" />
      <div className="h-40 rounded-2xl bg-[var(--color-card-muted)]" />
    </div>
  );
}

function Opportunities({ canManage }: { canManage: boolean }) {
  const [opportunities, setOpportunities] = useState<Opportunity[] | null>(null);
  const [error, setError] = useState("");
  /** What the form is open for: a new opportunity, or the one to edit. */
  const [editing, setEditing] = useState<Opportunity | "new" | null>(null);

  const refresh = useCallback(
    () =>
      listOpportunities()
        .then((found) => {
          setOpportunities(found);
          setError("");
        })
        .catch((e: Error) => setError(e.message)),
    []
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <>
      {canManage && (
        <button
          type="button"
          onClick={() => setEditing("new")}
          className={`${PRIMARY} mb-5 w-full`}
        >
          <Plus size={18} aria-hidden /> Post an opportunity
        </button>
      )}
      {error && (
        <div className="mb-4">
          <FormBanner tone="error">{error}</FormBanner>
        </div>
      )}
      {!opportunities && !error && <Loading />}
      {opportunities?.length === 0 && (
        <p className="text-sm text-[var(--color-ink-muted)]">
          {canManage
            ? "Nothing posted yet. Volunteers will see what you post here."
            : "No open opportunities right now. Please check back soon."}
        </p>
      )}
      <ul className="space-y-3">
        {opportunities?.map((opportunity) => (
          <OpportunityCard
            key={opportunity.id}
            opportunity={opportunity}
            canManage={canManage}
            onEdit={() => setEditing(opportunity)}
            onChanged={refresh}
          />
        ))}
      </ul>

      {editing && (
        <BottomSheet
          open
          title={editing === "new" ? "Post an opportunity" : "Edit opportunity"}
          onClose={() => setEditing(null)}
        >
          <OpportunityForm
            opportunity={editing === "new" ? undefined : editing}
            onSaved={() => {
              setEditing(null);
              refresh();
            }}
          />
        </BottomSheet>
      )}
    </>
  );
}
