/**
 * Access roles. These decide what the app shows; the database enforces them
 * (supabase/migrations/*_rbac.sql), so changing them here grants nothing.
 */

/** Lowest first: each role can do everything the ones before it can. */
export const ASSIGNABLE_ROLES = ["user", "admin", "super_admin"] as const;

export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];
/** A guest is anyone who is not signed in. */
export type Role = "guest" | AssignableRole;

export const ROLE_LABELS: Record<Role, string> = {
  guest: "Guest",
  user: "User",
  admin: "Admin",
  super_admin: "Super admin",
};

const RANK: Record<Role, number> = { guest: 0, user: 1, admin: 2, super_admin: 3 };

export function hasRole(role: Role, minimum: Role): boolean {
  return RANK[role] >= RANK[minimum];
}
