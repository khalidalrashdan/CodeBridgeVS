import { useEffect, useMemo, useState } from "react";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import { AuthContext } from "./AuthContext";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;

    let active = true;
    let currentUserId = null;

    const loadProfile = async (nextUser) => {
      if (!nextUser) {
        currentUserId = null;
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      currentUserId = nextUser.id;
      setUser(nextUser);
      const { data, error } = await supabase
        .from("profiles")
        .select("id, display_name, role")
        .eq("id", nextUser.id)
        .maybeSingle();

      if (!active || currentUserId !== nextUser.id) return;
      if (error) {
        console.error("Could not load user profile", error);
        setProfile(null);
      } else {
        setProfile(data);
      }
      setLoading(false);
    };

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) console.error("Could not restore the signed-in session", error);
      void loadProfile(data?.session?.user || null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      window.setTimeout(() => {
        if (active) void loadProfile(session?.user || null);
      }, 0);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const value = useMemo(() => ({
    user,
    profile,
    loading,
    configured: isSupabaseConfigured,
    async signIn(email, password) {
      if (!supabase) throw new Error("Supabase is not configured. Add your project URL and anon key to the environment.");
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      const { data: account, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();
      if (profileError) throw profileError;
      return account.role;
    },
    async signUp({ email, password, displayName, role }) {
      if (!supabase) throw new Error("Supabase is not configured. Add your project URL and anon key to the environment.");
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { display_name: displayName, role },
        },
      });
      if (error) throw error;
      return data;
    },
    async signOut() {
      if (!supabase) throw new Error("Supabase is not configured.");
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    },
  }), [loading, profile, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
