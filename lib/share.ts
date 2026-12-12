/** Shares a verse with the phone's share sheet, or copies it where there is none. */
export async function shareVerse({ ref, text }: { ref: string; text: string }): Promise<void> {
  const message = `"${text}" — ${ref} (KJV)`;
  try {
    if (navigator.share) await navigator.share({ text: message });
    else await navigator.clipboard.writeText(message);
  } catch {
    // The person closed the share sheet.
  }
}
