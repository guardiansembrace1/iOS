import type { SendEmail } from "../_shared/email.ts";
import { emailField, textField, UserError } from "../_shared/http.ts";

export interface Account {
  id: string;
  role: "user" | "volunteer" | "admin" | "super_admin";
  /** False until an invited person has followed their link. */
  confirmed: boolean;
}

export interface InviteDependencies {
  /** Whether the person asking is an admin or above. */
  callerIsAdmin: () => Promise<boolean>;
  findAccount: (email: string) => Promise<Account | null>;
  /** Creates the account if needed. The link lets its holder set the password. */
  createInvite: (email: string, fullName: string) => Promise<{ userId: string; link: string }>;
  /** Runs as the caller, so the database applies its own rules too. */
  makeVolunteer: (userId: string) => Promise<void>;
  markApproved: (requestId: string) => Promise<void>;
  sendEmail: SendEmail;
}

export type InviteResult =
  /** They already have a working account and can simply sign in. */
  | { outcome: "existing" }
  | { outcome: "emailed" }
  /** Email is not available, so the admin passes the link on. */
  | { outcome: "link"; link: string };

export function createInviteVolunteer(deps: InviteDependencies) {
  return async (body: Record<string, unknown>): Promise<InviteResult> => {
    if (!(await deps.callerIsAdmin())) {
      throw new UserError("Only admins can add volunteers.", 403);
    }
    const email = emailField(body.email);
    const fullName = textField(body.full_name, "their name", 120);

    const account = await deps.findAccount(email);
    // An invite link gives control of the account, so one is never made for an
    // admin: that would let an admin take over a super admin.
    if (account && (account.role === "admin" || account.role === "super_admin")) {
      throw new UserError("That person is already an admin.");
    }

    const invite = account?.confirmed ? null : await deps.createInvite(email, fullName);
    const userId = account?.id ?? invite?.userId;
    if (userId && account?.role !== "volunteer") await deps.makeVolunteer(userId);
    if (typeof body.request_id === "string") await deps.markApproved(body.request_id);

    if (!invite) {
      await deps.sendEmail({ to: email, ...welcomeBack(fullName) });
      return { outcome: "existing" };
    }
    const emailed = await deps.sendEmail({ to: email, ...invitation(fullName, invite.link) });
    return emailed ? { outcome: "emailed" } : { outcome: "link", link: invite.link };
  };
}

function invitation(fullName: string, link: string) {
  return {
    subject: "You're a Guardian's Embrace volunteer",
    text: [
      `Hello ${fullName},`,
      "Thank you for offering to serve. You have been approved as a volunteer with Guardian's Embrace.",
      `Choose a password to finish setting up your account:\n${link}`,
      "The link works once and expires soon. If it has expired, ask the team for a new one.",
    ].join("\n\n"),
  };
}

function welcomeBack(fullName: string) {
  return {
    subject: "You're a Guardian's Embrace volunteer",
    text: [
      `Hello ${fullName},`,
      "Thank you for offering to serve. You have been approved as a volunteer with Guardian's Embrace.",
      "You already have an account, so open the app and sign in with this email address.",
    ].join("\n\n"),
  };
}
