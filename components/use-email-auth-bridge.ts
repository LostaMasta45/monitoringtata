"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

// The built-in email provider returns sessions in the fragment. Custom SMTP
// templates use token_hash instead; both routes end at the same password UI.
export function useEmailAuthBridge(next: string) {
  const router = useRouter();
  const started = useRef(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (started.current) return;
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const accessToken = hash.get("access_token");
    const refreshToken = hash.get("refresh_token");
    const type = hash.get("type");
    if (!accessToken || !refreshToken || (type !== "invite" && type !== "recovery")) return;
    started.current = true;
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    setVerifying(true);
    void (async () => {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const db = createClient();
        const session = await db.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
        if (session.error) throw session.error;
        const verified = await db.auth.getUser();
        if (verified.error || !verified.data.user) throw new Error("Invalid invitation session");
        const query = new URLSearchParams({ mode: "update", flow: type, next });
        router.replace("/reset-password?" + query);
        router.refresh();
      } catch {
        setError("Tautan sudah tidak berlaku. Minta Admin mengirim ulang undangan atau gunakan pemulihan kata sandi.");
      } finally {
        setVerifying(false);
      }
    })();
  }, [next, router]);
  return { verifying, error };
}
