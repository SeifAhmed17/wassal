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
import { toast } from "react-toastify";
import { FiRefreshCw as RefreshCw } from "react-icons/fi";
import { AuthCard } from "@/components/app/auth-card";
import { Button } from "@/components/ui/button";
import { ApiError, api, onSessionEnded, refreshSession, setAccessToken } from "./api";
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
  // The first refresh failed for a reason other than "no session": the cookie may still be good.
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

  // On page load the refresh cookie, if still good, logs the user straight back in.
  const restore = useCallback(() => {
    setReady(false); // "Try again" waits like the first load, so the guard does not bounce to /login
    setUnreachable(false);
    refreshSession()
      .then(startSession)
      .catch((failure: unknown) => {
        if (failure instanceof ApiError && failure.status === 401) setUser(null);
        else setUnreachable(true);
      })
      .finally(() => setReady(true));
  }, [startSession]);

  useEffect(() => {
    onSessionEnded(endSession);
    restore();
  }, [endSession, restore]);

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
        try {
          await api.post("/auth/logout");
        } catch (failure) {
          // No answer: the server still holds the session, so keep it rather than pretend.
          if (failure instanceof ApiError && failure.status === 0) {
            toast.error("Couldn't log out. Check your connection and try again.");
            return;
          }
        }
        endSession();
      },
    }),
    [user, ready, startSession, endSession],
  );

  if (unreachable) {
    return (
      <AuthCard title="Can't reach Wassal" description="Check your connection, then try again.">
        <Button className="w-full" animatedLabel="Try again" onClick={restore}>
          <RefreshCw aria-hidden />
        </Button>
      </AuthCard>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth needs <AuthProvider> around it.");
  return auth;
}
