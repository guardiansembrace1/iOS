import type { AssignableRole } from "./roles";
import { supabase } from "./supabase";

export interface Person {
  id: string;
  email: string | null;
  full_name: string | null;
  role: AssignableRole;
}

export const PEOPLE_PAGE_SIZE = 50;

/** Admins and above. Rejects with an Error that can be shown to the reader. */
export async function listPeople(search: string): Promise<Person[]> {
  const { data, error } = await supabase.rpc("list_people", {
    search,
    max_rows: PEOPLE_PAGE_SIZE,
  });
  if (error) throw new Error(friendlyError(error.code, error.message, "Could not load people."));
  return data as Person[];
}

/** Super admins only. Rejects with an Error that can be shown to the reader. */
export async function setUserRole(userId: string, role: AssignableRole): Promise<void> {
  const { error } = await supabase.rpc("set_user_role", { target: userId, new_role: role });
  if (error) throw new Error(friendlyError(error.code, error.message, "Could not change the role."));
}

/** The database writes these two kinds of message for people; others are technical. */
function friendlyError(code: string, message: string, fallback: string): string {
  return code === "42501" || code === "P0001" ? message : `${fallback} Please try again.`;
}
