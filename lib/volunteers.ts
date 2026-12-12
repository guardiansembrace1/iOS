import { invokeFunction } from "./functions";
import { supabase } from "./supabase";

export interface VolunteerApplication {
  full_name: string;
  email: string;
  phone: string;
  reason: string;
  availability: string;
}

export interface VolunteerRequest extends Omit<VolunteerApplication, "phone"> {
  id: string;
  phone: string | null;
  created_at: string;
}

export type InviteResult =
  | { outcome: "existing" }
  | { outcome: "emailed" }
  | { outcome: "link"; link: string };

const OFFLINE = "Could not reach the server. Check your connection and try again.";

/** `website` is a trap for bots: people never see it, so it is always empty. */
export function applyToVolunteer(application: VolunteerApplication & { website: string }) {
  return invokeFunction<{ received: true }>(
    "volunteer-apply",
    { ...application },
    {
      offline: OFFLINE,
      unavailable:
        "We could not send your application. Please email info@guardiansembrace.org instead.",
    }
  );
}

/** Admins and above. */
export async function listPendingRequests(): Promise<VolunteerRequest[]> {
  const { data, error } = await supabase
    .from("volunteer_requests")
    .select("id, full_name, email, phone, reason, availability, created_at")
    .eq("status", "pending")
    .order("created_at");
  if (error) throw new Error("Could not load applications. Please try again.");
  return data;
}

/** Makes someone a volunteer and invites them to sign in. Admins and above. */
export function inviteVolunteer(person: { full_name: string; email: string; request_id?: string }) {
  return invokeFunction<InviteResult>("volunteer-invite", person, {
    offline: OFFLINE,
    unavailable: "Could not add this volunteer. Please try again.",
  });
}

/** Admins and above. */
export async function declineRequest(requestId: string): Promise<void> {
  const { error } = await supabase.rpc("review_volunteer_request", {
    request_id: requestId,
    decision: "declined",
  });
  if (error) throw new Error("Could not decline this application. Please try again.");
}
