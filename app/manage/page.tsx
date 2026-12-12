"use client";
import PeopleList from "@/components/manage/PeopleList";
import { hasRole } from "@/lib/roles";
import { useProfile } from "@/lib/useProfile";

/** Hiding this page is a courtesy. The database refuses anyone who is not an admin. */
export default function ManagePage() {
  const { role, userId, loading } = useProfile();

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

  const canChangeRoles = hasRole(role, "super_admin");
  return (
    <div className="p-5 pb-10">
      <h1 className="font-[family-name:var(--font-heading)] text-2xl text-[var(--color-ink)]">
        Manage people
      </h1>
      <p className="mb-5 mt-1 text-sm text-[var(--color-ink-muted)]">
        {canChangeRoles
          ? "Choose what each person can do."
          : "Only a super admin can change roles."}
      </p>
      <PeopleList currentUserId={userId} canChangeRoles={canChangeRoles} />
    </div>
  );
}
