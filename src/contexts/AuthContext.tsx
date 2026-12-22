'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  ApiRequestError,
  api,
  authRequest,
  json,
  logoutRequest,
  refreshSession,
  setSessionListener,
} from '@/lib/api';
import type { User } from '@/lib/types';

type Result = { ok: boolean; error?: string };

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<Result>;
  signup: (name: string, email: string, password: string) => Promise<Result>;
  logout: () => Promise<void>;
  updateProfile: (data: { name?: string; phone?: string | null }) => Promise<Result>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const toResult = (err: unknown): Result => ({
  ok: false,
  error: err instanceof ApiRequestError ? err.message : 'Unable to reach the server. Please try again.',
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setSessionListener(setUser);
    // Restore the session from the httpOnly refresh cookie, if any.
    refreshSession().finally(() => setIsLoading(false));
    // Clean up data left behind by the old localStorage-based mock auth.
    localStorage.removeItem('luxestay-users');
    localStorage.removeItem('luxestay-user');
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<Result> => {
    try {
      const session = await authRequest('/api/auth/login', { email, password });
      setUser(session.user);
      return { ok: true };
    } catch (err) {
      return toResult(err);
    }
  }, []);

  const signup = useCallback(async (name: string, email: string, password: string): Promise<Result> => {
    try {
      const session = await authRequest('/api/auth/register', { name, email, password });
      setUser(session.user);
      return { ok: true };
    } catch (err) {
      return toResult(err);
    }
  }, []);

  const logout = useCallback(async () => {
    await logoutRequest().catch(() => undefined);
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (data: { name?: string; phone?: string | null }) => {
    try {
      const res = await api<{ user: User }>('/api/auth/me', { method: 'PATCH', ...json(data) });
      setUser(res.user);
      return { ok: true } as Result;
    } catch (err) {
      return toResult(err);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated: !!user, isLoading, login, signup, logout, updateProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
