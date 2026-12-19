import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { AdminRole, Profile } from '@/types/database';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  adminRole: AdminRole | null;
  isAdmin: boolean;
  loading: boolean;
  sendPhoneOtp: (e164Phone: string) => Promise<{ error: string | null }>;
  verifyPhoneOtp: (e164Phone: string, token: string) => Promise<{ error: string | null }>;
  signInWithEmailPassword: (email: string, password: string) => Promise<{ error: string | null }>;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [adminRole, setAdminRole] = useState<AdminRole | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUserRecords = useCallback(async (uid: string) => {
    const [profileRes, roleRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', uid).maybeSingle(),
      supabase
        .from('admin_roles')
        .select('*')
        .eq('user_id', uid)
        .eq('is_active', true)
        .maybeSingle(),
    ]);

    if (!profileRes.error && profileRes.data) {
      setProfile(profileRes.data as Profile);
    } else {
      setProfile(null);
    }

    if (!roleRes.error && roleRes.data) {
      setAdminRole(roleRes.data as AdminRole);
    } else {
      setAdminRole(null);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(async ({ data: { session: currentSession } }) => {
      if (!mounted) return;
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      if (currentSession?.user) {
        await fetchUserRecords(currentSession.user.id);
      }
      if (mounted) setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!mounted) return;
      setSession(newSession);
      setUser(newSession?.user ?? null);
      if (newSession?.user) {
        await fetchUserRecords(newSession.user.id);
      } else {
        setProfile(null);
        setAdminRole(null);
      }
      if (mounted) setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchUserRecords]);

  const sendPhoneOtp = async (e164Phone: string): Promise<{ error: string | null }> => {
    const { error } = await supabase.auth.signInWithOtp({
      phone: e164Phone,
    });
    if (error) {
      return { error: error.message };
    }
    return { error: null };
  };

  const verifyPhoneOtp = async (
    e164Phone: string,
    token: string,
  ): Promise<{ error: string | null }> => {
    const { data, error } = await supabase.auth.verifyOtp({
      phone: e164Phone,
      token: token.trim(),
      type: 'sms',
    });
    if (error) {
      return { error: error.message };
    }
    if (data.user) {
      await fetchUserRecords(data.user.id);
    }
    return { error: null };
  };

  const signInWithEmailPassword = async (
    email: string,
    password: string,
  ): Promise<{ error: string | null }> => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      return { error: error.message };
    }
    if (data.user) {
      await fetchUserRecords(data.user.id);
    }
    return { error: null };
  };

  const refreshProfile = async () => {
    if (user) {
      await fetchUserRecords(user.id);
    }
  };

  const signOut = async () => {
    if (user && adminRole?.is_active) {
      try {
        await supabase.from('audit_logs').insert({
          actor_id: user.id,
          actor_phone: user.phone ?? user.email ?? null,
          action: 'admin_logout',
          entity_type: 'auth',
          entity_id: user.id,
          details: { role: adminRole.role },
        });
      } catch {
        // Proceed with sign-out even if audit insert fails
      }
    }
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
    setAdminRole(null);
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        adminRole,
        isAdmin: Boolean(adminRole?.is_active),
        loading,
        sendPhoneOtp,
        verifyPhoneOtp,
        signInWithEmailPassword,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
