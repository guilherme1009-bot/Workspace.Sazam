import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import type { Profile } from "@/types/database";

export function useProfile() {
  const { profile, refreshProfile } = useAuth();
  return { profile, refreshProfile };
}

export function useSettings() {
  const { session } = useAuth();
  const [settings, setSettings] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!session?.user) return;
    let active = true;
    (async () => {
      const { data } = await supabase
        .from("settings")
        .select("*")
        .eq("user_id", session.user.id)
        .maybeSingle();
      if (active) {
        setSettings(data);
        setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [session?.user]);

  const updateSettings = async (patch: Record<string, unknown>) => {
    if (!session?.user) return;
    const { data } = await supabase
      .from("settings")
      .upsert({ user_id: session.user.id, ...patch }, { onConflict: "user_id" })
      .select()
      .maybeSingle();
    setSettings(data);
  };

  return { settings, loading, updateSettings };
}

export async function updateProfile(id: string, patch: Partial<Profile>) {
  const { data, error } = await supabase
    .from("profiles")
    .update(patch)
    .eq("id", id)
    .select()
    .maybeSingle();
  if (error) throw error;
  return data;
}
