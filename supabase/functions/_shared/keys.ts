/** Supabase API keys, whichever generation the project uses. */

type KeyRing = Record<string, string>;

function keyRing(name: string): KeyRing {
  const raw = Deno.env.get(name);
  return raw ? (JSON.parse(raw) as KeyRing) : {};
}

export function requireEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

/** Every key that carries service-role access to this project. */
export function serviceKeys(): string[] {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const current = Object.values(keyRing("SUPABASE_SECRET_KEYS"));
  return legacy ? [...current, legacy] : current;
}

export function serviceKey(): string {
  const key = keyRing("SUPABASE_SECRET_KEYS")["default"] ?? serviceKeys()[0];
  if (!key) throw new Error("No Supabase service key is available to this function");
  return key;
}
