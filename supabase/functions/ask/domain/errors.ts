export type AskErrorCode =
  | "invalid_request"
  | "sign_in_required"
  | "question_too_long"
  | "unknown_pool"
  | "rate_limited"
  | "unavailable";

/** A failure whose message is safe, and written, for the reader to see. */
export class AskError extends Error {
  readonly code: AskErrorCode;
  readonly retryAfterSeconds?: number;

  constructor(code: AskErrorCode, message: string, retryAfterSeconds?: number) {
    super(message);
    this.name = "AskError";
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}
