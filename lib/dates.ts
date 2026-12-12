/** An ISO time as a value for <input type="datetime-local">, in local time. */
export function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

/** The reverse. Null when the field is empty. */
export function fromLocalInput(value: string): string | null {
  return value ? new Date(value).toISOString() : null;
}

/** Such as "Sat, Dec 19, 9:00 AM – 12:00 PM". */
export function formatWhen(startsAt: string, endsAt: string | null): string {
  const day = { weekday: "short", month: "short", day: "numeric" } as const;
  const time = { hour: "numeric", minute: "2-digit" } as const;
  const start = new Date(startsAt);
  const from = start.toLocaleString(undefined, { ...day, ...time });
  if (!endsAt) return from;
  const end = new Date(endsAt);
  const sameDay = start.toDateString() === end.toDateString();
  return `${from} – ${end.toLocaleString(undefined, sameDay ? time : { ...day, ...time })}`;
}
