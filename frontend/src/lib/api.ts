import axios from "axios";
import type { TokenResponse } from "./types";

declare module "axios" {
  interface AxiosRequestConfig {
    retried?: boolean;
  }
}

type ProblemDetails = { title?: string; detail?: string; errors?: Record<string, string[]> };

const FALLBACK = "Something went wrong. Try again.";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    problem: ProblemDetails,
  ) {
    super(
      problem.detail ?? Object.values(problem.errors ?? {})[0]?.[0] ?? problem.title ?? FALLBACK,
    );
  }
}

export const errorMessage = (error: unknown) => (error instanceof Error ? error.message : FALLBACK);

let accessToken: string | null = null;
let sessionEnded = () => {};

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function onSessionEnded(handler: () => void) {
  sessionEnded = handler;
}

export const api = axios.create({ baseURL: "/api/v1", withCredentials: true });

export const get = <T>(url: string, params?: Record<string, string | number | undefined>) =>
  api.get<T>(url, { params }).then((response) => response.data);

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.set("Authorization", `Bearer ${accessToken}`);
  return config;
});

const refresh = async () => (await api.post<TokenResponse>("/auth/refresh")).data;
let refreshing: Promise<TokenResponse> | null = null;

export function refreshSession() {
  refreshing ??= (async () => {
    const data = await (navigator.locks
      ? navigator.locks.request("wassal-refresh", refresh)
      : refresh());
    accessToken = data.accessToken;
    return data;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

api.interceptors.response.use(undefined, async (error: unknown) => {
  if (!axios.isAxiosError(error)) throw error;
  const { config, response } = error;
  if (!response) throw new ApiError(0, { title: "Can't reach Wassal. Check your connection." });

  if (
    response.status === 401 &&
    config &&
    !config.retried &&
    !["/auth/login", "/auth/refresh"].includes(config.url ?? "")
  ) {
    try {
      await refreshSession();
    } catch (failure) {
      if (!(failure instanceof ApiError && failure.status === 401)) throw failure;
      accessToken = null;
      sessionEnded();
      throw new ApiError(401, { title: "Your session ended. Log in again." });
    }
    return api.request({ ...config, retried: true });
  }

  throw new ApiError(response.status, (response.data ?? {}) as ProblemDetails);
});
