"use client";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import FormBanner from "@/components/auth/FormBanner";
import PersonCard from "@/components/manage/PersonCard";
import { listPeople, PEOPLE_PAGE_SIZE, setUserRole, type Person } from "@/lib/people";
import { rolesGrantableBy, type AssignableRole, type Role } from "@/lib/roles";

interface PeopleListProps {
  currentUserId: string;
  currentRole: Role;
  /** Change it to load the list again. */
  version: number;
}

const SEARCH_DELAY_MS = 300;

export default function PeopleList({ currentUserId, currentRole, version }: PeopleListProps) {
  const [search, setSearch] = useState("");
  const [people, setPeople] = useState<Person[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      listPeople(search)
        .then((found) => {
          if (!active) return;
          setPeople(found);
          setError("");
        })
        .catch((e: Error) => active && setError(e.message));
    }, SEARCH_DELAY_MS);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, version]);

  async function changeRole(person: Person, role: AssignableRole) {
    setError("");
    try {
      await setUserRole(person.id, role);
      setPeople((all) => all?.map((p) => (p.id === person.id ? { ...p, role } : p)) ?? null);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-muted)]"
          aria-hidden
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search people by name or email"
          placeholder="Search by name or email"
          className="min-h-11 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] py-2.5 pl-9 pr-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-gold-dark)]"
        />
      </div>

      {error && <FormBanner tone="error">{error}</FormBanner>}

      {!people && !error && (
        <div className="h-40 animate-pulse rounded-2xl bg-[var(--color-card-muted)]" />
      )}

      {people?.length === 0 && (
        <p className="py-6 text-center text-sm text-[var(--color-ink-muted)]">No one matches.</p>
      )}

      {people && people.length > 0 && (
        <ul className="space-y-3">
          {people.map((person) => (
            <PersonCard
              key={person.id}
              person={person}
              isYou={person.id === currentUserId}
              // Your own role is fixed, so you cannot lock yourself out by mistake.
              grantable={
                person.id === currentUserId ? [] : rolesGrantableBy(currentRole, person.role)
              }
              onChangeRole={(role) => changeRole(person, role)}
            />
          ))}
        </ul>
      )}

      {people?.length === PEOPLE_PAGE_SIZE && (
        <p className="text-center text-xs text-[var(--color-ink-muted)]">
          Showing the first {PEOPLE_PAGE_SIZE}. Search to find someone else.
        </p>
      )}
    </div>
  );
}
