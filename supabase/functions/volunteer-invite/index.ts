/** Makes someone a volunteer and gives them a way to sign in. Admins only. */
import { createClient } from "npm:@supabase/supabase-js@2.116.0";
import { corsHeaders } from "npm:@supabase/supabase-js@2.116.0/cors";
import { sendEmail } from "../_shared/email.ts";
import { jsonHandler, UserError } from "../_shared/http.ts";
import { requireEnv, serviceKey } from "../_shared/keys.ts";
import { type Account, createInviteVolunteer } from "./invite.ts";

const auth = { persistSession: false, autoRefreshToken: false };
const url = requireEnv("SUPABASE_URL");
const service = createClient(url, serviceKey(), { auth });

/** A client with the caller's own rights, for everything the database can check. */
function clientFor(request: Request) {
  const authorization = request.headers.get("authorization");
  const apiKey = request.headers.get("apikey");
  if (!authorization || !apiKey) throw new UserError("Please sign in.", 401);
  return createClient(url, apiKey, { auth, global: { headers: { Authorization: authorization } } });
}

/** Where the invite link lands. Must be in the project's allowed redirect URLs. */
function passwordPage(request: Request): string | undefined {
  const app = Deno.env.get("APP_URL") ?? request.headers.get("origin");
  return app ? `${app.replace(/\/$/, "")}/reset-password` : undefined;
}

Deno.serve(
  jsonHandler(corsHeaders, (body, request) => {
    const caller = clientFor(request);
    const run = createInviteVolunteer({
      async callerIsAdmin() {
        const { data, error } = await caller.rpc("has_role", { minimum: "admin" });
        return !error && data === true;
      },
      async findAccount(email) {
        const { data, error } = await service
          .rpc("find_account", { p_email: email })
          .maybeSingle<Account>();
        if (error) throw new Error(`find_account: ${error.message}`);
        return data;
      },
      async createInvite(email, fullName) {
        const { data, error } = await service.auth.admin.generateLink({
          type: "invite",
          email,
          options: { data: { full_name: fullName }, redirectTo: passwordPage(request) },
        });
        if (error) throw new Error(`generateLink: ${error.message}`);
        return { userId: data.user.id, link: data.properties.action_link };
      },
      async makeVolunteer(userId) {
        const { error } = await caller.rpc("set_user_role", {
          target: userId,
          new_role: "volunteer",
        });
        if (error) throw new Error(`set_user_role: ${error.message}`);
      },
      async markApproved(requestId) {
        const { error } = await caller.rpc("review_volunteer_request", {
          request_id: requestId,
          decision: "approved",
        });
        if (error) throw new Error(`review_volunteer_request: ${error.message}`);
      },
      sendEmail,
    });
    return run(body);
  })
);
