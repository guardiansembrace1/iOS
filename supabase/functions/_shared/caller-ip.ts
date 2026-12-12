/** Counting requests by IP address without storing the address. */

/**
 * Cloudflare sets cf-connecting-ip itself, whereas a caller can send any
 * x-forwarded-for it likes. The latter is only there for local runs.
 */
export function ipOf(request: Request): string | null {
  return (
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    null
  );
}

/** An IPv6 household controls a whole /64, so that is what gets counted. */
function ipGroup(ip: string): string {
  if (!ip.includes(":") || ip.includes(".")) return ip;
  const [head, tail = ""] = ip.split("::");
  const left = head.split(":").filter(Boolean);
  const right = tail.split(":").filter(Boolean);
  const zeros = Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0");
  return [...left, ...zeros, ...right].slice(0, 4).join(":");
}

/** Keyed, so stored values cannot be turned back into addresses by guessing. */
export async function hashIp(ip: string | null, secret: string): Promise<string> {
  if (!ip) return "unknown";
  const encoder = new TextEncoder();
  const algorithm = { name: "HMAC", hash: "SHA-256" };
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), algorithm, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(ipGroup(ip)));
  return Array.from(new Uint8Array(signature), (b) => b.toString(16).padStart(2, "0")).join("");
}
