"use client";

import React, { createContext, useCallback, useEffect, useReducer } from "react";
import { apiRequest } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import {
  clearClientSession,
  getStoredAccessToken,
  getStoredRefreshToken,
  getStoredUser,
  saveClientSession,
  updateStoredUser
} from "@/lib/auth/session";
import type { AuthTokens, AuthUser } from "@/types";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthState {
  user: AuthUser | null;
  status: AuthStatus;
}

type AuthAction =
  | { type: "SET_LOADING" }
  | { type: "SET_AUTHENTICATED"; payload: AuthUser }
  | { type: "SET_UNAUTHENTICATED" };

export interface AuthContextValue extends AuthState {
  setSession: (user: AuthUser, tokens: AuthTokens) => void;
  refreshUser: () => Promise<AuthUser | null>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case "SET_LOADING":
      return { ...state, status: "loading" };
    case "SET_AUTHENTICATED":
      return { user: action.payload, status: "authenticated" };
    case "SET_UNAUTHENTICATED":
      return { user: null, status: "unauthenticated" };
    default:
      return state;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, {
    user: null,
    status: "loading"
  });

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    const token = getStoredAccessToken();
    const refreshToken = getStoredRefreshToken();

    if (!token && !refreshToken) {
      clearClientSession();
      dispatch({ type: "SET_UNAUTHENTICATED" });
      return null;
    }

    try {
      const response = await apiRequest<{ user: AuthUser }>(API_ENDPOINTS.auth.me);
      if (response.success && response.data?.user) {
        updateStoredUser(response.data.user);
        dispatch({ type: "SET_AUTHENTICATED", payload: response.data.user });
        return response.data.user;
      }
      clearClientSession();
      dispatch({ type: "SET_UNAUTHENTICATED" });
      return null;
    } catch {
      clearClientSession();
      dispatch({ type: "SET_UNAUTHENTICATED" });
      return null;
    }
  }, []);

  useEffect(() => {
    const cachedUser = getStoredUser();
    const token = getStoredAccessToken();
    if (cachedUser && token) {
      dispatch({ type: "SET_AUTHENTICATED", payload: cachedUser });
    }
    void refreshUser();
  }, [refreshUser]);

  const setSession = useCallback((user: AuthUser, tokens: AuthTokens) => {
    saveClientSession(user, tokens);
    dispatch({ type: "SET_AUTHENTICATED", payload: user });
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = getStoredRefreshToken();
    clearClientSession();
    dispatch({ type: "SET_UNAUTHENTICATED" });
    if (refreshToken) {
      try {
        await apiRequest(API_ENDPOINTS.auth.logout, {
          method: "POST",
          body: { refreshToken },
          skipAuth: true
        });
      } catch {
        // Session is already cleared locally
      }
    }
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, setSession, refreshUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
