"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { onReminderTapped, refreshReminders } from "@/lib/reminders";

/**
 * Keeps the coming week of verse reminders scheduled, and opens the verse when
 * one is tapped. Renders nothing.
 */
export default function ReminderSync() {
  const router = useRouter();

  useEffect(() => {
    refreshReminders().catch((error) => console.error("Could not schedule reminders:", error));
    return onReminderTapped((path) => router.push(path));
  }, [router]);

  return null;
}
