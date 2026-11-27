import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import type { AuthError, Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { Profile } from '../lib/commerce';

type AuthValue = {
  /** False until VITE_SUPABASE_URL and the publishable key are set. */
  configured: boolean;
  /** True while the initial session or the current user's profile loads. */
  loading: boolean;
  session: Session | null;
  profile: Profile | null;
  isAdmin: boolean;
  signIn: (
    email: string,
    password: string,
  ) => Promise<{ error: AuthError | null; profile: Profile | null }>;
  signUp: (
    email: string,
    password: string,
    fullName: string,
  ) => Promise<{ error: AuthError | null; needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

async function fetchProfile(userId: string) {
  if (!supabase) return null;
  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  return data;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionReady, setSessionReady] = useState(!supabase);
  // The profile is stored with the user id it belongs to, so a stale profile
  // is never shown for a different (or signed-out) user.
  const [loaded, setLoaded] = useState<{
    userId: string;
    profile: Profile | null;
  } | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setSessionReady(true);
    });
    // Keep this callback synchronous: awaiting Supabase calls inside it can
    // deadlock the auth client. Profile loading happens in the effect below.
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setSessionReady(true);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user.id ?? null;
  useEffect(() => {
    if (!userId) return;
    let active = true;
    void fetchProfile(userId).then((profile) => {
      if (active) setLoaded({ userId, profile });
    });
    return () => {
      active = false;
    };
  }, [userId]);

  const profile = userId && loaded?.userId === userId ? loaded.profile : null;
  const loading =
    !sessionReady || (userId !== null && loaded?.userId !== userId);

  const value: AuthValue = {
    configured: supabase !== null,
    loading,
    session,
    profile,
    isAdmin: profile?.role === 'admin',
    async signIn(email, password) {
      if (!supabase) return { error: null, profile: null };
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error || !data.user) return { error, profile: null };
      const signedIn = await fetchProfile(data.user.id);
      setLoaded({ userId: data.user.id, profile: signedIn });
      return { error: null, profile: signedIn };
    },
    async signUp(email, password, fullName) {
      if (!supabase) return { error: null, needsConfirmation: false };
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          // Display name only; roles are never read from user metadata.
          data: { full_name: fullName },
          emailRedirectTo: `${window.location.origin}/login`,
        },
      });
      return { error, needsConfirmation: !error && !data.session };
    },
    async signOut() {
      if (!supabase) return;
      await supabase.auth.signOut();
      setLoaded(null);
    },
    async refreshProfile() {
      if (!userId) return;
      setLoaded({ userId, profile: await fetchProfile(userId) });
    },
  };

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  const value = use(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
