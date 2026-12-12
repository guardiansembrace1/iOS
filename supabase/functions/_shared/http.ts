/** Request handling shared by the volunteer functions. */

/** A failure whose message is written for the person using the app. */
export class UserError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "UserError";
    this.status = status;
  }
}

/** Wraps a JSON endpoint: CORS, parsing, and errors as { error: { message } }. */
export function jsonHandler(
  corsHeaders: Record<string, string>,
  run: (body: Record<string, unknown>, request: Request) => Promise<unknown>
) {
  const reply = (body: unknown, status = 200) =>
    Response.json(body, { status, headers: corsHeaders });

  return async (request: Request): Promise<Response> => {
    if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
    try {
      if (request.method !== "POST") throw new UserError("Use POST.");
      const body: unknown = await request.json().catch(() => null);
      if (typeof body !== "object" || body === null) throw new UserError("Send a JSON object.");
      return reply(await run(body as Record<string, unknown>, request));
    } catch (error) {
      if (error instanceof UserError) return reply({ error: { message: error.message } }, error.status);
      console.error("request failed:", error);
      return reply({ error: { message: "Something went wrong. Please try again." } }, 500);
    }
  };
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Trimmed text from a form field. */
export function textField(value: unknown, label: string, maxLength: number): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) throw new UserError(`Please fill in ${label}.`);
  if (text.length > maxLength) {
    throw new UserError(`Please keep ${label} under ${maxLength} characters.`);
  }
  return text;
}

export function emailField(value: unknown): string {
  const email = textField(value, "your email", 254).toLowerCase();
  if (!EMAIL.test(email)) throw new UserError("That does not look like a valid email address.");
  return email;
}
