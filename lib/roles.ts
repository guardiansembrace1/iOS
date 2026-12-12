/**
 * Access roles. These decide what the app shows; the database enforces them
 * (supabase/migrations), so changing them here grants nothing.
 */

/** Lowest first: each role can do everything the ones before it can. */
export const ASSIGNABLE_ROLES = ["user", "volunteer", "admin", "super_admin"] as const;

export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];
/** A guest is anyone who is not signed in, which is most readers. */
export type Role = "guest" | AssignableRole;

export const ROLE_LABELS: Record<Role, string> = {
  guest: "Guest",
  user: "User",
  volunteer: "Volunteer",
  admin: "Admin",
  super_admin: "Super admin",
};

const RANK: Record<Role, number> = { guest: 0, user: 1, volunteer: 2, admin: 3, super_admin: 4 };

export function hasRole(role: Role, minimum: Role): boolean {
  return RANK[role] >= RANK[minimum];
}

/**
 * The roles someone may give to a person who has `current` now. Empty when they
 * may not change it: only super admins decide who is an admin.
 */
export function rolesGrantableBy(role: Role, current: AssignableRole): AssignableRole[] {
  if (role === "super_admin") return [...ASSIGNABLE_ROLES];
  if (role === "admin" && !hasRole(current, "admin")) return ["user", "volunteer"];
  return [];
}
