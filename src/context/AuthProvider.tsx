"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Profile, UserRole } from "@/types/database";

interface AuthContextValue {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  isDM: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  profile: null,
  loading: true,
  isDM: false,
  refreshProfile: async () => {},
  signOut: async () => {},
});

function normalizeRole(rawRole: unknown): UserRole {
  return String(rawRole ?? "").trim().toLowerCase() === "dm" ? "dm" : "player";
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const userRef = useRef<User | null>(null);

  const fetchProfile = useCallback(async (currentUser: User | null) => {
    if (!currentUser) {
      setProfile(null);
      return;
    }

    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("profiles")
      .select("id, username, role")
      .eq("id", currentUser.id)
      .maybeSingle();

    if (error) {
      console.warn(
        "[AuthProvider] Failed to read public.profiles:",
        error.code,
        error.message,
        error.hint ?? ""
      );
    }

    if (!error && data) {
      setProfile({
        id: data.id,
        username:
          data.username ||
          (currentUser.user_metadata?.username as string | undefined) ||
          currentUser.email?.split("@")[0] ||
          "Путник",
        role: normalizeRole(data.role),
      });
      return;
    }

    // Fallback only if the row does not exist or table privileges are missing
    const fallbackName =
      (currentUser.user_metadata?.username as string | undefined) ||
      currentUser.email?.split("@")[0] ||
      "Путник";

    setProfile({
      id: currentUser.id,
      username: fallbackName,
      role: "player",
    });
  }, []);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    let mounted = true;

    async function init() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!mounted) return;
        const currentUser = session?.user ?? null;
        userRef.current = currentUser;
        setUser(currentUser);
        await fetchProfile(currentUser);
      } catch {
        if (mounted) {
          userRef.current = null;
          setUser(null);
          setProfile(null);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    init();

    // Deferring fetchProfile with setTimeout(..., 0) avoids Supabase JS v2's
    // internal auth lock contention when making PostgREST calls inside onAuthStateChange.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const currentUser = session?.user ?? null;
      userRef.current = currentUser;
      setUser(currentUser);

      if (!currentUser) {
        setProfile(null);
        setLoading(false);
        return;
      }

      setTimeout(async () => {
        if (!mounted) return;
        await fetchProfile(currentUser);
        if (mounted) setLoading(false);
      }, 0);
    });

    // Re-sync role from public.profiles whenever the user returns to the browser tab
    function handleFocus() {
      if (mounted && userRef.current) {
        void fetchProfile(userRef.current);
      }
    }

    window.addEventListener("focus", handleFocus);

    return () => {
      mounted = false;
      window.removeEventListener("focus", handleFocus);
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  const refreshProfile = useCallback(async () => {
    await fetchProfile(userRef.current);
  }, [fetchProfile]);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    await supabase.auth.signOut();
    userRef.current = null;
    setUser(null);
    setProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isDM: profile?.role === "dm",
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
