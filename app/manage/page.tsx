"use client";
import { useState } from "react";
import AddVolunteer from "@/components/manage/AddVolunteer";
import PeopleList from "@/components/manage/PeopleList";
import VolunteerRequests from "@/components/manage/VolunteerRequests";
import PageHeader from "@/components/PageHeader";
import { hasRole } from "@/lib/roles";
import { useProfile } from "@/lib/useProfile";

/** Hiding this page is a courtesy. The database refuses anyone who is not an admin. */
export default function ManagePage() {
  const { role, userId, loading } = useProfile();
  // Bumped when someone becomes a volunteer, to load the people list again.
  const [peopleVersion, setPeopleVersion] = useState(0);
  const refreshPeople = () => setPeopleVersion((version) => version + 1);

  if (loading) {
    return (
      <div className="animate-pulse space-y-3 p-5">
        <div className="h-8 w-1/3 rounded bg-[var(--color-card-muted)]" />
        <div className="h-24 rounded-2xl bg-[var(--color-card-muted)]" />
      </div>
    );
  }

  if (!userId || !hasRole(role, "admin")) {
    return (
      <div className="flex min-h-full items-center justify-center px-6 text-center">
        <p className="text-sm text-[var(--color-ink-muted)]">This page is for admins.</p>
      </div>
    );
  }

  return (
    <div className="p-5 pb-10">
      <PageHeader title="Manage" back={{ href: "/profile", label: "Profile" }} />

      <Section title="Volunteer applications">
        <VolunteerRequests onApproved={refreshPeople} />
      </Section>
      <Section title="Add a volunteer">
        <AddVolunteer onAdded={refreshPeople} />
      </Section>
      <Section title="People">
        <p className="mb-3 text-sm text-[var(--color-ink-muted)]">
          {hasRole(role, "super_admin")
            ? "Users cannot sign in. Volunteers and admins can."
            : "You can add and remove volunteers. A super admin chooses the admins."}
        </p>
        <PeopleList currentUserId={userId} currentRole={role} version={peopleVersion} />
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
        {title}
      </h2>
      {children}
    </section>
  );
}
