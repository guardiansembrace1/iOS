/**
 * First line of crisis detection: runs on every question, before anything that
 * could fail, cost money or turn the person away.
 *
 * It leans towards false alarms. Showing 988 to someone studying the subject is
 * a small cost; missing someone in danger is not. Wording it misses can still
 * be caught by the model, which is told to flag crisis itself.
 */

const SELF = "(?:myself|my self|my ?life)";
const OTHERS = "(?:himself|herself|themselves|themself)";

const CRISIS_PATTERNS: RegExp[] = [
  /\bsuicid/,
  /\bself[- ]?harm/,
  new RegExp(`\\b(?:kill|killing|hurt|hurting|harm|harming|cut|cutting|hang|hanging|shoot|shooting) ${SELF}\\b`),
  /\b(?:end|ending|take|taking) (?:my (?:own )?life|it all)\b/,
  /\bi (?:just |really |only )?(?:want|wanna|wish|need|hope|plan|am going|am ready) ?(?:to )?(?:die|be dead|i was dead|i were dead)\b/,
  /\b(?:wish|wished) i (?:was|were|had) (?:dead|never (?:been )?born)\b/,
  /\b(?:don'?t|do not|no longer) want to (?:live|be alive|exist|wake up)\b/,
  /\b(?:better off (?:dead|without me)|no reason to live|nothing to live for|can'?t go on)\b/,
  /\bwants to die\b/,
  new RegExp(`\\b(?:wants?|going|trying|tried|threatening|threatened|thinking) (?:to|of|about) (?:kill|hurt|harm)(?:ing)? ${OTHERS}\\b`),
  /\b(?:overdose|overdosing|overdosed)\b/,
  /\b(?:he|she|someone|husband|wife|partner|boyfriend|girlfriend|dad|father|mom|mother) (?:is |keeps )?(?:hits|hitting|beats|beating|abuses|abusing|hurts|hurting) me\b/,
  /\bi(?:'?m| am) (?:in danger|not safe|being abused)\b/,
];

export function suggestsCrisis(text: string): boolean {
  const normalised = text
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[^a-z0-9'\- ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return CRISIS_PATTERNS.some((pattern) => pattern.test(normalised));
}
