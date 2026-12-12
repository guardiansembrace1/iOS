import { supabase } from "./supabase";

/** What an admin fills in. Times are ISO strings. */
export interface OpportunityDetails {
  title: string;
  description: string | null;
  location: string | null;
  starts_at: string | null;
  ends_at: string | null;
  /** People needed in total. Null means no limit. */
  slots_available: number | null;
}

export interface Opportunity extends OpportunityDetails {
  id: string;
  taken: number;
  /** Whether the person signed in has taken it. */
  mine: boolean;
}

export interface Signup {
  id: string;
  full_name: string | null;
  email: string;
}

/** The database writes these messages for people: a broken rule, or no access. */
const READABLE = ["P0001", "42501"];

function check(error: { code: string; message: string } | null, fallback: string) {
  if (error) throw new Error(READABLE.includes(error.code) ? error.message : fallback);
}

/** Volunteers and above. */
export async function listOpportunities(): Promise<Opportunity[]> {
  const { data, error } = await supabase.rpc("list_opportunities");
  check(error, "Could not load opportunities. Please try again.");
  return data as Opportunity[];
}

export async function takeOpportunity(id: string): Promise<void> {
  const { error } = await supabase.rpc("take_opportunity", { target: id });
  check(error, "Could not sign you up. Please try again.");
}

export async function leaveOpportunity(id: string): Promise<void> {
  const { error } = await supabase.rpc("leave_opportunity", { target: id });
  check(error, "Could not cancel. Please try again.");
}

/** Posts a new opportunity, or changes the one with `id`. Admins and above. */
export async function saveOpportunity(details: OpportunityDetails, id?: string): Promise<void> {
  const table = supabase.from("volunteer_opportunities");
  const { error } = await (id ? table.update(details).eq("id", id) : table.insert(details));
  if (error) throw new Error("Could not save this opportunity. Please try again.");
}

/** Also removes its sign-ups. Admins and above. */
export async function deleteOpportunity(id: string): Promise<void> {
  const { error } = await supabase.rpc("delete_opportunity", { target: id });
  check(error, "Could not delete this opportunity. Please try again.");
}

/** Admins and above. */
export async function listSignups(id: string): Promise<Signup[]> {
  const { data, error } = await supabase.rpc("list_signups", { target: id });
  check(error, "Could not load who signed up. Please try again.");
  return data as Signup[];
}
