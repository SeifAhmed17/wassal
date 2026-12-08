import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api, onSessionEnded, refreshSession, setAccessToken } from "./api";
import type { Me, Role, TokenResponse } from "./types";

/** Where each role lands after logging in. */
export const LANDING: Record<Role, string> = { Leader: "/today", Rider: "/trip" };

type Auth = {
  user: Me | null;
  /** False until the first refresh has answered. */
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  /** Takes the token pair that login, refresh and change-password return. */
  startSession: (tokens: TokenResponse) => void;
};

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);

  const startSession = useCallback((tokens: TokenResponse) => {
    setAccessToken(tokens.accessToken);
    setUser(tokens.user);
  }, []);

  const endSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  // On page load the refresh cookie, if still good, logs the user straight back in.
  useEffect(() => {
    onSessionEnded(endSession);
    refreshSession()
      .then(startSession)
      .catch(() => setUser(null))
      .finally(() => setReady(true));
  }, [startSession, endSession]);

  const value = useMemo<Auth>(
    () => ({
      user,
      ready,
      startSession,
      login: async (email, password) => {
        const { data } = await api.post<TokenResponse>("/auth/login", { email, password });
        startSession(data);
      },
      logout: async () => {
        await api.post("/auth/logout").catch(() => undefined);
        endSession();
      },
    }),
    [user, ready, startSession, endSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth needs <AuthProvider> around it.");
  return auth;
}
