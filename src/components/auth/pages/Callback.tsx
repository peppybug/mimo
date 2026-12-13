"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell, Loading, NotConfigured } from "@/components/auth/ui";
import { buttonClass } from "@/components/ui/Button";
import { safeNext } from "@/lib/auth/redirect";
import { authConfigured, supabase } from "@/lib/supabase";

/**
 * Where Google sign-in returns. Exchanges the one-time PKCE code for a session (the code is useless without
 * the verifier this browser stored when the flow started), then continues to a validated same-site page.
 */
export function Callback() {
  const router = useRouter();
  const ran = useRef(false);
  const [failed, setFailed] = useState<string | null>(null);

  useEffect(() => {
    if (!authConfigured || ran.current) return;
    ran.current = true;
    const q = new URLSearchParams(window.location.search);
    const h = new URLSearchParams(window.location.hash.slice(1));
    const code = q.get("code");
    const next = safeNext(q.get("next"));
    const err = q.get("error_description") ?? h.get("error_description") ?? q.get("error") ?? h.get("error");
    window.history.replaceState(null, "", window.location.pathname);

    (async () => {
      if (err || !code) return setFailed(err === "access_denied" || /denied|cancel/i.test(err ?? "") ? "You cancelled the Google sign-in." : "We couldn't finish signing you in.");
      const { error } = await supabase().auth.exchangeCodeForSession(code);
      if (error) return setFailed("That sign-in link expired or was opened in a different browser.");
      router.replace(next);
    })();
  }, [router]);

  if (!authConfigured) return <NotConfigured />;
  if (!failed) return <Loading label="Signing you in…" />;
  return (
    <AuthShell title="Sign-in didn't finish" intro={`${failed} Please try again.`} who="pebble" mood="surprised">
      <Link href="/signin/" className={buttonClass({ variant: "lime", size: "lg", className: "w-full" })}>
        Back to sign in
      </Link>
    </AuthShell>
  );
}
