import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { FiRefreshCw as RefreshCw } from "react-icons/fi";
import { toast } from "react-toastify";
import { AuthCard } from "@/components/app/auth-card";
import { Button } from "@/components/ui/button";
import { ApiError, api, onSessionEnded, refreshSession, setAccessToken } from "./api";
import type { Me, Role, TokenResponse } from "./types";

export const LANDING: Record<Role, string> = { Leader: "/today", Rider: "/trip" };

type Auth = {
  user: Me | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  startSession: (tokens: TokenResponse) => void;
};

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);
  const [unreachable, setUnreachable] = useState(false);

  const startSession = useCallback((tokens: TokenResponse) => {
    setAccessToken(tokens.accessToken);
    setUser(tokens.user);
  }, []);

  const endSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  const restore = useCallback(() => {
    setReady(false);
    setUnreachable(false);
    refreshSession()
      .then(startSession)
      .catch((failure: unknown) => {
        if (!(failure instanceof ApiError && failure.status === 401)) setUnreachable(true);
      })
      .finally(() => setReady(true));
  }, [startSession]);

  useEffect(() => {
    onSessionEnded(endSession);
    restore();
  }, [endSession, restore]);

  if (unreachable) {
    return (
      <AuthCard title="Can't reach Wassal" description="Check your connection, then try again.">
        <Button className="w-full" animatedLabel="Try again" onClick={restore}>
          <RefreshCw aria-hidden />
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        ready,
        startSession,
        login: async (email, password) =>
          startSession((await api.post<TokenResponse>("/auth/login", { email, password })).data),
        logout: async () => {
          try {
            await api.post("/auth/logout");
          } catch (failure) {
            if (failure instanceof ApiError && failure.status === 0) {
              toast.error("Couldn't log out. Check your connection and try again.");
              return;
            }
          }
          endSession();
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth needs <AuthProvider> around it.");
  return auth;
}
