/** Takes volunteer applications from the public form. No account needed. */
import { createClient } from "npm:@supabase/supabase-js@2.116.0";
import { corsHeaders } from "npm:@supabase/supabase-js@2.116.0/cors";
import { hashIp, ipOf } from "../_shared/caller-ip.ts";
import { sendEmail } from "../_shared/email.ts";
import { jsonHandler } from "../_shared/http.ts";
import { requireEnv, serviceKey } from "../_shared/keys.ts";
import { createApply } from "./apply.ts";

const HOUR_MS = 60 * 60 * 1000;

const key = serviceKey();
const supabase = createClient(requireEnv("SUPABASE_URL"), key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const apply = createApply({
  async recentCount(source) {
    const { count, error } = await supabase
      .from("volunteer_requests")
      .select("id", { count: "exact", head: true })
      .eq("source_hash", source)
      .gte("created_at", new Date(Date.now() - HOUR_MS).toISOString());
    if (error) throw new Error(`volunteer_requests: ${error.message}`);
    return count ?? 0;
  },
  async save(application, source) {
    const { error } = await supabase
      .from("volunteer_requests")
      .insert({ ...application, source_hash: source });
    if (error) throw new Error(`volunteer_requests: ${error.message}`);
  },
  sendEmail,
  notify: Deno.env.get("VOLUNTEER_NOTIFY_EMAIL"),
});

Deno.serve(
  jsonHandler(corsHeaders, async (body, request) => apply(body, await hashIp(ipOf(request), key)))
);
