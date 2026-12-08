import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, api, onSessionEnded, setAccessToken } from "./api";

/** A fake server answer: below 400 it resolves, otherwise it rejects like axios does. */
function reply(config: InternalAxiosRequestConfig, status: number, data: unknown = {}) {
  const response: AxiosResponse = { data, status, statusText: "", headers: {}, config };
  if (status < 400) return Promise.resolve(response);
  return Promise.reject(
    new AxiosError(`Status ${status}`, "ERR_BAD_REQUEST", config, null, response),
  );
}

const rider = {
  id: "7b1f0c9e-0000-0000-0000-000000000001",
  name: "Rider One",
  email: "rider1@wassal.test",
  role: "Rider",
  mustChangePassword: false,
};
const pause = () => new Promise((resolve) => setTimeout(resolve, 20));

describe("api", () => {
  beforeEach(() => setAccessToken("expired"));

  it("repeats requests that failed together after one shared refresh", async () => {
    let refreshCalls = 0;
    api.defaults.adapter = async (config) => {
      if (config.url === "/auth/refresh") {
        refreshCalls++;
        await pause();
        return reply(config, 200, { accessToken: "fresh", expiresAt: "", user: rider });
      }
      return config.headers.get("Authorization") === "Bearer fresh"
        ? reply(config, 200, { url: config.url })
        : reply(config, 401);
    };

    const [trip, map] = await Promise.all([api.get("/my/trip"), api.get("/map")]);

    expect(refreshCalls).toBe(1);
    expect(trip.data).toEqual({ url: "/my/trip" });
    expect(map.data).toEqual({ url: "/map" });
  });

  it("ends the session when the refresh is refused", async () => {
    const ended = vi.fn();
    onSessionEnded(ended);
    api.defaults.adapter = (config) => reply(config, 401);

    await expect(api.get("/my/trip")).rejects.toMatchObject({ status: 401 });
    expect(ended).toHaveBeenCalledTimes(1);
  });

  it("keeps the session when the refresh fails without a 401", async () => {
    const ended = vi.fn();
    onSessionEnded(ended);
    for (const status of [0, 503]) {
      api.defaults.adapter = (config) =>
        config.url === "/auth/refresh" && status === 0
          ? Promise.reject(new AxiosError("Network Error", "ERR_NETWORK", config))
          : reply(config, config.url === "/auth/refresh" ? status : 401);
      await expect(api.get("/my/trip")).rejects.toMatchObject({ status });
    }
    expect(ended).not.toHaveBeenCalled();
  });

  it("does not refresh when the login itself is refused", async () => {
    let refreshCalls = 0;
    api.defaults.adapter = (config) => {
      if (config.url === "/auth/refresh") refreshCalls++;
      return reply(config, 401, {
        status: 401,
        title: "Unauthorized",
        detail: "Wrong email or password.",
      });
    };

    await expect(api.post("/auth/login", {})).rejects.toThrow("Wrong email or password.");
    expect(refreshCalls).toBe(0);
  });

  it("shows the detail, else the first field error, else the title", () => {
    expect(
      new ApiError(409, { title: "Conflict", detail: "Changed by someone else." }).message,
    ).toBe("Changed by someone else.");
    expect(
      new ApiError(400, { title: "Bad", errors: { Price: ["Price is too high."] } }).message,
    ).toBe("Price is too high.");
    expect(new ApiError(404, { title: "Not found" }).message).toBe("Not found");
  });
});
