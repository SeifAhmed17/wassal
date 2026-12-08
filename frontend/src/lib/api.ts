import axios from "axios";
import type { TokenResponse } from "./types";

declare module "axios" {
  interface AxiosRequestConfig {
    /** Set on the one repeat of a request that failed with 401. */
    retried?: boolean;
  }
}

export type ProblemDetails = {
  status?: number;
  title?: string;
  detail?: string;
  errors?: Record<string, string[]>;
};

/** The server's detail, else the first field error, else the title. */
export function problemMessage(problem: ProblemDetails) {
  const firstError = Object.values(problem.errors ?? {})[0]?.[0];
  return problem.detail ?? firstError ?? problem.title ?? "Something went wrong. Try again.";
}

/** Every failed request becomes this, with the server's message ready to show. */
export class ApiError extends Error {
  readonly status: number;
  readonly problem: ProblemDetails;

  constructor(status: number, problem: ProblemDetails) {
    super(problemMessage(problem));
    this.status = status;
    this.problem = problem;
  }
}

export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong. Try again.";

const toProblem = (data: unknown): ProblemDetails =>
  typeof data === "object" && data !== null ? (data as ProblemDetails) : {};

// The access token lives here only: never in storage or a cookie.
let accessToken: string | null = null;
let sessionEnded = () => {};

export function setAccessToken(token: string | null) {
  accessToken = token;
}

/** auth.tsx registers what happens when the refresh cookie stops working. */
export function onSessionEnded(handler: () => void) {
  sessionEnded = handler;
}

export const api = axios.create({ baseURL: "/api/v1", withCredentials: true });

/** GET that returns the body; empty params are left out of the URL. */
export const get = <T>(url: string, params?: Record<string, string | number | undefined>) =>
  api.get<T>(url, { params }).then((response) => response.data);

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.set("Authorization", `Bearer ${accessToken}`);
  return config;
});

let refreshing: Promise<TokenResponse> | null = null;

/**
 * POST /auth/refresh, shared: every request that fails while one is running waits for it.
 * The server rotates the cookie on each use, so two refreshes at once would log the user out.
 * A Web Lock makes other tabs wait their turn, so the second one refreshes with the new cookie.
 * ponytail: browsers without navigator.locks (and jsdom) skip the lock, so two tabs can still race.
 */
export function refreshSession() {
  const refresh = async () => (await api.post<TokenResponse>("/auth/refresh")).data;
  const run = async (): Promise<TokenResponse> =>
    navigator.locks ? await navigator.locks.request("wassal-refresh", refresh) : refresh();
  refreshing ??= run()
    .then((data) => {
      accessToken = data.accessToken;
      return data;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

// A 401 here means "wrong password" or "no session", not "token expired".
const NO_REFRESH = ["/auth/login", "/auth/refresh"];

api.interceptors.response.use(undefined, async (error: unknown) => {
  if (!axios.isAxiosError(error)) throw error;
  const { config, response } = error;
  if (!response) throw new ApiError(0, { title: "Can't reach Wassal. Check your connection." });

  if (
    response.status === 401 &&
    config &&
    !config.retried &&
    !NO_REFRESH.includes(config.url ?? "")
  ) {
    try {
      await refreshSession();
    } catch (failure) {
      // Only a refused refresh ends the session; a dropped connection or a 5xx must not.
      if (!(failure instanceof ApiError && failure.status === 401)) throw failure;
      accessToken = null;
      sessionEnded();
      throw new ApiError(401, { title: "Your session ended. Log in again." });
    }
    return api.request({ ...config, retried: true });
  }

  throw new ApiError(response.status, toProblem(response.data));
});
