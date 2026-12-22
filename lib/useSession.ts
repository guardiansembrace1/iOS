"use client";
import { useEffect, useState } from "react";
import { supabase } from "./supabase";

export type SessionStatus = "loading" | "signed-in" | "signed-out";

/** Whether someone is signed in on this device. Updates when they sign in or out. */
export function useSession(): SessionStatus {
  const [status, setStatus] = useState<SessionStatus>("loading");

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setStatus(data.session ? "signed-in" : "signed-out");
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setStatus(session ? "signed-in" : "signed-out");
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return status;
}
