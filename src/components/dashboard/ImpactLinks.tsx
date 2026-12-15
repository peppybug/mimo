"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { supabase } from "@/lib/supabase";

/**
 * Whether to show the MIMO Impact links in the account area: "My applications" once someone has applied, and
 * "Reviews" for reviewers. Only decides what to show; the database decides what anyone can read or change.
 */
export function useImpactLinks() {
  const { user } = useAuth();
  const [state, setState] = useState({ applications: false, reviewer: false });
  useEffect(() => {
    if (!user) return;
    const sb = supabase();
    let alive = true;
    Promise.all([
      sb.from("impact_applications").select("id", { count: "exact", head: true }).eq("user_id", user.id),
      sb.rpc("is_impact_reviewer"),
    ]).then(([a, r]) => {
      if (alive) setState({ applications: (a.count ?? 0) > 0, reviewer: !r.error && r.data === true });
    });
    return () => {
      alive = false;
    };
  }, [user]);
  return state;
}
