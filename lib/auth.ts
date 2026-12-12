import { hasRole, type AssignableRole } from "./roles";
import { supabase } from "./supabase";

/**
 * Where Supabase sends people back to after they click a link in an email
 * (set or reset your password).
 *
 * Every URL this returns must also be listed under
 * Supabase dashboard -> Authentication -> URL Configuration -> Redirect URLs,
 * or the link in the email will be rejected.
 *
 * Note for the Capacitor build: inside the native shell the origin is
 * capacitor://localhost rather than an https:// address, so the native app
 * needs its own deep-link scheme adding to that allow-list before email
 * links will work on a phone. On the web dev server this just works.
 */
export function authRedirectUrl(path: string): string | undefined {
  if (typeof window === "undefined") return undefined;
  return `${window.location.origin}${path}`;
}

/**
 * Signs in, for volunteers and admins only. An account without one of those
 * roles is signed straight back out. Returns a message when it did not work.
 */
export async function signIn(email: string, password: string): Promise<string | null> {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return friendlyAuthError(error.message);

  const { data: access, error: accessError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", data.user.id)
    .maybeSingle<{ role: AssignableRole }>();
  if (!accessError && hasRole(access?.role ?? "user", "volunteer")) return null;

  await signOut();
  return accessError
    ? "We could not check your access. Please try again."
    : "Sign-in is only for volunteers. You can apply from the Mission tab.";
}

export async function signOut() {
  return supabase.auth.signOut();
}

/** Sends the "reset your password" email. */
export async function sendPasswordReset(email: string) {
  return supabase.auth.resetPasswordForEmail(email, {
    redirectTo: authRedirectUrl("/reset-password"),
  });
}

/** Sets a new password once the user has arrived from the reset email. */
export async function updatePassword(password: string) {
  return supabase.auth.updateUser({ password });
}

/**
 * Supabase returns technically-worded errors. This maps the ones people
 * actually hit onto plain English, and leaves anything unexpected alone.
 */
export function friendlyAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) {
    return "That email and password do not match an account.";
  }
  if (m.includes("email not confirmed")) {
    return "Please confirm your email address first — check your inbox for the link.";
  }
  if (m.includes("user already registered") || m.includes("already been registered")) {
    return "An account already exists for that email. Try signing in instead.";
  }
  if (m.includes("password should be at least")) {
    return "That password is too short.";
  }
  if (m.includes("rate limit") || m.includes("too many requests")) {
    return "Too many attempts. Please wait a minute and try again.";
  }
  if (m.includes("failed to fetch") || m.includes("network")) {
    return "Could not reach the server. Check your connection and try again.";
  }
  return message;
}
