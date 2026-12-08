# Wassal Frontend, Deploy and SRS Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Wassal's React app (rider pages phone-first, leader pages computer-first), the deploy script that ships it with the API to MonsterASP, and the rewritten SRS.

**Architecture:** A Vite + React 19 single-page app in `frontend/`, served in production from the API's `wwwroot/` (same origin, base URL `/api/v1`). In development Vite runs on port 5174 and proxies `/api` to the backend on 5250. The access token lives in a module variable; the refresh token is the server's HttpOnly cookie `wassal_refresh`. Every page reads the API through TanStack Query, which refetches every 30 s and on focus. Small windows use HHMS's native `<dialog>` `Modal`. The city map is one plain-SVG component with hand-placed coordinates.

**Tech Stack:** React 19, TypeScript 5.8, Vite 8, Tailwind 4, react-router-dom 7, TanStack Query 5, axios, Formik + Yup, sonner, lucide-react, clsx + tailwind-merge, Vitest 4 + Testing Library, ESLint 9 + Prettier, npm. PowerShell 5.1 for the deploy and PDF scripts.

**Spec:** `docs/superpowers/specs/2026-12-07-web-app-design.md`. This plan covers sections 6 (frontend), 7 (deploy) and 9 (documents). The backend (sections 4, 5, 8 backend parts) is in `docs/superpowers/plans/2026-12-07-wassal-backend.md`.

---

## Global constraints

- **Branch:** all work on `wassal-web` in `D:\ds-project` (repo `SeifAhmed17/wassal`, private).
- **Ports:** frontend dev server 5174 (`strictPort`), backend 5250. The app always calls `/api/v1/...` (relative), so the same build works locally behind the Vite proxy and online.
- **UI language:** English.
- **Versions:** as in HHMS's `frontend/package.json` (copied below). Not taken: `js-cookie`, `@types/js-cookie`, the Lovable integration.
- **Tokens:** the access token is kept in memory only (`src/lib/api.ts`), never in `localStorage`, `sessionStorage` or a cookie.
- **Secrets never in a file of the repo.** `deploy/api-settings.json` and `*.publishsettings` hold passwords: `.gitignore` already keeps them out; never print, copy, commit or send them. Never open `D:\HHMS\deploy\api-settings.json` or any `*.publishSettings` file.
- **`D:\HHMS` is read-only.** Files are copied *from* it; nothing is written there, and no command is run inside it.
- **Prettier:** HHMS's settings, except `"endOfLine": "auto"`. HHMS says `crlf`, but its files are LF on disk, so `eslint-plugin-prettier` would flag every line of every file written by a tool. `auto` keeps whatever the file has.
- **Build runs the type checker:** `"build": "tsc && vite build"` (HHMS's build is `vite build` only, so type errors never surface there).
- **tsconfig is strict** (copied from HHMS): `exactOptionalPropertyTypes` and `noUncheckedIndexedAccess` are on. Never pass `undefined` to an optional prop typed without `| undefined`; guard every index lookup.
- **One check command per task:** `npm run check` = Prettier write, ESLint, `tsc`, Vitest. ESLint warnings from `react-refresh/only-export-components` are acceptable; errors are not.
- **Commits:** every task ends with one commit. Commit messages carry no `Co-Authored-By` or any other AI attribution line.
- **PROGRESS.md:** each task's commit also updates `PROGRESS.md` in the repo root: the task's item moves to `[x]` (only once its check ran), and one line is added under `## 🆕 What changed in this update`. Blocked items are `[!]` with what they wait on.
- Shell commands below are for Git Bash (the Bash tool), except where marked PowerShell.

## Files

```
frontend/
  package.json  package-lock.json  vite.config.ts  vitest.config.ts  tsconfig.json
  eslint.config.js  .prettierrc  .prettierignore  index.html
  scripts/make-icons.ps1          the two PNG app icons (System.Drawing)
  public/
    favicon.svg  manifest.webmanifest  icon-192.png  icon-512.png
  src/
    main.tsx  App.tsx  styles.css (HHMS's, trimmed)
    test/setup.ts                 copied from HHMS
    lib/
      utils.ts                    cn(), copied from HHMS
      format.ts (+ .test.ts)      Cairo day, times, EGP
      types.ts                    the API's shapes
      api.ts (+ .test.ts)         axios instance, in-memory token, single-flight refresh, ApiError
      auth.tsx                    AuthProvider, useAuth, LANDING
      schemas.ts (+ .test.ts)     every form's Yup rules, cleanPhone, firstError
      map-layout.ts (+ .test.ts)  area positions, roadKey, routeRoads
      queries.ts                  shared queries: map, users/riders, my trip, today
      news.ts (+ .test.ts)        "new order for you" detection
    components/ui/                button input label skeleton sonner password-input textarea (copied)
    components/app/
      common.tsx  modal.tsx       copied from HHMS, icons from lucide-react
      shell.tsx                   sidebar / phone side menu, role links
      guard.tsx                   Guard, Home redirect, NotAllowed
      auth-card.tsx               the centred card of login and change-password
      field.tsx                   Field, selectClass, PlaceOptions, DialogButtons
      loading.tsx                 skeleton / error / data for one query
      table.tsx                   Table, Th, Td
      status-badge.tsx            order status pill
      city-map.tsx                the SVG map
      watchers.tsx                the two refresh toasts
    pages/
      login.tsx  change-password.tsx
      rider/   trip.tsx  order-dialogs.tsx  history.tsx  account.tsx
      leader/  today.tsx  orders.tsx  order-form.tsx  assign.tsx  customers.tsx
               reports.tsx  map.tsx  accounts.tsx
deploy/
  deploy.ps1  api-settings.example.json
docs/
  srs/  build-pdf.py  a-day.svg  architecture.svg  order-status.svg  trip-example.svg
SRS.md  SRS.pdf
```

## Tasks

1. Scaffold the frontend
2. API client, in-memory token and auth
3. Form rules (Yup)
4. Shell, guards, login and change password
5. Map layout, CityMap and shared page pieces
6. Leader: Map page
7. Rider: Trip page and the two dialogs
8. Rider: History and Account
9. Leader: Today
10. Leader: Orders and the order forms
11. Leader: Assign
12. Leader: Customers
13. Leader: Reports
14. Leader: Accounts
15. Refresh toasts, manifest and icons
16. Full check and browser walk-through
17. Deploy script
18. Bring the SRS up to date with the code

Tasks 6–14 depend only on tasks 1–5 and on the API contract, not on each other's code, but each one adds its route to `src/App.tsx`: run them one after another, or merge `App.tsx` by hand if they run in parallel. Tasks 16 and 17 need the backend plan done; task 17's real publish and task 16's first login need Seif.

---

### Task 1: Scaffold the frontend

**Files:**
- Create: `frontend/package.json`, `frontend/vite.config.ts`, `frontend/eslint.config.js`, `frontend/.prettierrc`, `frontend/.prettierignore`, `frontend/index.html`, `frontend/public/favicon.svg`, `frontend/src/main.tsx`, `frontend/src/App.tsx`, `frontend/src/lib/format.ts`, `frontend/src/lib/format.test.ts`
- Copy from HHMS: `tsconfig.json`, `vitest.config.ts`, `src/test/setup.ts`, `src/lib/utils.ts`, `src/components/ui/{button,input,label,skeleton,sonner,password-input,textarea}.tsx`, `src/components/app/{common,modal}.tsx` (icons switched to `lucide-react`), `src/styles.css` (trimmed)

**Interfaces:**
- `format.ts` exports `cairoYmd(date?: Date): string`, `addDaysYmd(day: string, days: number): string`, `fmtTime(iso: string): string`, `fmtDay(day: string): string`, `fmtEGP(amount: number): string`.
- From HHMS (unchanged): `Button`, `buttonVariants({variant, size, className})`, `Input`, `Label`, `Skeleton`, `Toaster`, `PasswordInput`, `Textarea`, `cn()`, `PageHeader`, `Panel`, `EmptyState`, `SkeletonRows`, `FieldError`, `SubmitButton`, `ConfirmDialog`, `InlineAlert`, `Modal({open, onOpenChange, title, children, className?})`.

- [ ] **Step 1: Branch and tools**

```bash
cd /d/ds-project && (git switch wassal-web 2>/dev/null || git switch -c wassal-web) && node --version && npm --version
```

Expected: `Switched to branch 'wassal-web'` (or `Switched to a new branch 'wassal-web'`), then Node `v20.19` or newer (`v22.12`+ also fine; Vite 8 needs one of these) and an npm version.

- [ ] **Step 2: Write `frontend/package.json`**

```json
{
  "name": "wassal-frontend",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite dev",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "typecheck": "tsc",
    "lint": "eslint .",
    "format": "prettier --write .",
    "test": "vitest run",
    "test:watch": "vitest",
    "check": "prettier --write . && eslint . && tsc && vitest run"
  },
  "dependencies": {
    "@tailwindcss/vite": "^4.2.1",
    "@tanstack/react-query": "^5.101.1",
    "axios": "^1.22.0",
    "clsx": "^2.1.1",
    "formik": "^2.4.9",
    "lucide-react": "^0.575.0",
    "react": "^19.2.0",
    "react-dom": "^19.2.0",
    "react-icons": "^5.7.0",
    "react-router-dom": "^7.18.7",
    "sonner": "^2.0.7",
    "tailwind-merge": "^3.5.0",
    "tailwindcss": "^4.2.1",
    "yup": "^1.7.1"
  },
  "devDependencies": {
    "@eslint/js": "^9.32.0",
    "@testing-library/jest-dom": "^6.6.0",
    "@testing-library/react": "^16.0.0",
    "@types/node": "^22.16.5",
    "@types/react": "^19.2.0",
    "@types/react-dom": "^19.2.0",
    "@vitejs/plugin-react": "^5.2.0",
    "eslint": "^9.32.0",
    "eslint-config-prettier": "^10.1.1",
    "eslint-plugin-prettier": "^5.2.6",
    "eslint-plugin-react-hooks": "^5.2.0",
    "eslint-plugin-react-refresh": "^0.4.20",
    "globals": "^15.15.0",
    "jsdom": "^20.0.3",
    "prettier": "^3.7.3",
    "typescript": "^5.8.3",
    "typescript-eslint": "^8.56.1",
    "vite": "^8.4.1",
    "vitest": "^4.1.10"
  }
}
```

- [ ] **Step 3: Write the configs**

`frontend/vite.config.ts`:

```ts
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { tsconfigPaths: true },
  // The app always calls /api/v1; in development Vite hands those calls to the backend.
  server: { port: 5174, strictPort: true, proxy: { "/api": "http://localhost:5250" } },
});
```

`frontend/eslint.config.js` (HHMS's, without its server-only import rule):

```js
import js from "@eslint/js";
import eslintPluginPrettier from "eslint-plugin-prettier/recommended";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: { ecmaVersion: 2022, globals: globals.browser },
    plugins: { "react-hooks": reactHooks, "react-refresh": reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      "@typescript-eslint/no-unused-vars": "off",
    },
  },
  eslintPluginPrettier,
);
```

`frontend/.prettierrc`:

```json
{
  "printWidth": 100,
  "semi": true,
  "singleQuote": false,
  "trailingComma": "all",
  "endOfLine": "auto"
}
```

`frontend/.prettierignore`:

```
dist
package-lock.json
```

- [ ] **Step 4: Copy the unchanged HHMS pieces**

```bash
cd /d/ds-project/frontend && H=/d/HHMS/frontend \
&& mkdir -p src/test src/lib src/components/ui src/components/app src/pages/rider src/pages/leader public scripts \
&& cp "$H/tsconfig.json" "$H/vitest.config.ts" . \
&& cp "$H/src/test/setup.ts" src/test/ \
&& cp "$H/src/lib/utils.ts" src/lib/ \
&& for f in button input label skeleton sonner password-input textarea; do cp "$H/src/components/ui/$f.tsx" src/components/ui/; done \
&& for f in common modal; do sed 's#@/components/ui/icons#lucide-react#' "$H/src/components/app/$f.tsx" > "src/components/app/$f.tsx"; done \
&& { sed -n '1,248p' "$H/src/styles.css"; sed -n '262,271p' "$H/src/styles.css"; } > src/styles.css \
&& grep -c "date-popover\|@media print" src/styles.css; grep -c "components/ui/icons" src/components/app/*.tsx; grep -c "@utility" src/styles.css
```

Expected: `0` for `src/styles.css`, `src/components/app/common.tsx:0` and `src/components/app/modal.tsx:0`, then `2` (the `tnum` and `mono-id` utilities survived). Lines 249–260 of HHMS's CSS are the `.date-popover` block and 273–347 the `@media print` block; both are HHMS-only. `common.tsx` and `modal.tsx` import `AlertCircle`, `ChevronLeft`, `ChevronRight`, `Inbox`, `Loader2` and `X`, which `lucide-react` exports under the same names.

- [ ] **Step 5: Write `index.html`, the favicon, `main.tsx` and a first `App.tsx`**

`frontend/index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="description" content="Wassal: orders, riders and trips for a shop in Hurghada." />
    <meta name="theme-color" content="#1f6fba" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Source+Code+Pro:wght@400;500&display=swap"
      rel="stylesheet"
    />
    <title>Wassal</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

`frontend/public/favicon.svg`:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="16" fill="#1f6fba"/>
  <text x="32" y="44" text-anchor="middle" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="34" font-weight="700" fill="#ffffff">W</text>
</svg>
```

`frontend/src/main.tsx`:

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("The page has no #root element.");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

`frontend/src/App.tsx` (replaced in Task 4):

```tsx
export function App() {
  return <p className="p-10 text-2xl font-semibold text-primary">Wassal</p>;
}
```

- [ ] **Step 6: Write the failing test `frontend/src/lib/format.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { addDaysYmd, cairoYmd, fmtEGP, fmtTime } from "./format";

describe("format", () => {
  it("counts a day in Cairo time, not UTC", () => {
    // 23:30 in Cairo on 7 December is 21:30 UTC; 00:30 on the 8th is 22:30 UTC.
    expect(cairoYmd(new Date("2026-12-07T21:30:00Z"))).toBe("2026-12-07");
    expect(cairoYmd(new Date("2026-12-07T22:30:00Z"))).toBe("2026-12-08");
  });

  it("moves days across months and years", () => {
    expect(addDaysYmd("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDaysYmd("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDaysYmd("2026-12-07", -29)).toBe("2026-11-08");
  });

  it("shows times in Cairo and money in EGP", () => {
    expect(fmtTime("2026-12-07T12:30:00Z")).toBe("14:30");
    expect(fmtEGP(1250)).toBe("1,250\u2009EGP");
  });
});
```

- [ ] **Step 7: Install and see the test fail**

```bash
cd /d/ds-project/frontend && npm install && npx vitest run
```

Expected: `npm install` ends without `npm ERR!` and writes `package-lock.json`; Vitest fails with `Failed to resolve import "./format"` (or `Cannot find module`).

- [ ] **Step 8: Write `frontend/src/lib/format.ts`**

```ts
// The server sends UTC times; Wassal always shows them in Egypt's time.
const TZ = "Africa/Cairo";

const ymdFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const timeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
// A YYYY-MM-DD day has no time zone of its own, so it is read and shown as UTC.
const dayFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  weekday: "short",
  day: "2-digit",
  month: "short",
  year: "numeric",
});
const numberFormat = new Intl.NumberFormat("en-US");

/** Today, or the given moment, as YYYY-MM-DD in Cairo. */
export const cairoYmd = (date: Date = new Date()) => ymdFormat.format(date);

/** A YYYY-MM-DD day moved by whole days. */
export function addDaysYmd(day: string, days: number) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** "14:30" in Cairo. */
export const fmtTime = (iso: string) => timeFormat.format(new Date(iso));

/** "Mon 07 Dec 2026" for a YYYY-MM-DD day. */
export const fmtDay = (day: string) => dayFormat.format(new Date(`${day}T00:00:00Z`));

/** "1,250 EGP" with a thin space. */
export const fmtEGP = (amount: number) => `${numberFormat.format(amount)}\u2009EGP`;
```

- [ ] **Step 9: Run the whole check**

```bash
cd /d/ds-project/frontend && npm run check
```

Expected: Prettier lists the files it wrote, ESLint prints no errors, `tsc` prints nothing, and Vitest ends with `Test Files  1 passed (1)` and `Tests  3 passed (3)`. If `tsc` reports an error inside a file copied from HHMS, fix it in the copy (never in HHMS) and note it in the commit message.

- [ ] **Step 10: See the app run**

```bash
cd /d/ds-project/frontend && npm run build && ls dist
```

Expected: `vite build` prints `✓ built in`, and `dist` holds `index.html`, `favicon.svg` and `assets/`. Optionally `npm run dev` and open `http://localhost:5174`: the word "Wassal" in HHMS's blue on the Inter font.

- [ ] **Step 11: Commit**

Update `PROGRESS.md` (Frontend → scaffold `[x]`, one "What changed" line), then:

```bash
cd /d/ds-project && git add frontend PROGRESS.md && git commit -m "Frontend: scaffold from HHMS (configs, UI pieces, styles, Cairo format helpers)"
```

Expected: one commit; `git status` shows `node_modules/` and `dist/` are not tracked.

---

### Task 2: API client, in-memory token and auth

**Files:**
- Create: `frontend/src/lib/types.ts`, `frontend/src/lib/api.ts`, `frontend/src/lib/api.test.ts`, `frontend/src/lib/auth.tsx`

**Interfaces:**
- `types.ts`: every shape of the API contract (below).
- `api.ts` exports `api` (axios instance, base `/api/v1`, `withCredentials`), `get<T>(url, params?)`, `setAccessToken(token | null)`, `onSessionEnded(handler)`, `refreshSession(): Promise<TokenResponse>` (single-flight), `ApiError` (`status`, `problem`, `message`), `problemMessage(problem)`, `errorMessage(error: unknown)`, `type ProblemDetails`.
- `auth.tsx` exports `AuthProvider`, `useAuth(): { user, ready, login, logout, startSession }`, `LANDING: Record<Role, string>`.

- [ ] **Step 1: Write `frontend/src/lib/types.ts`**

```ts
// The API's shapes (base /api/v1, camelCase, enums as strings, times as ISO UTC).

export type Role = "Leader" | "Rider";

export type Me = {
  id: string;
  name: string;
  email: string;
  role: Role;
  mustChangePassword: boolean;
};

/** What login, refresh and change-password return. The refresh token is the HttpOnly cookie. */
export type TokenResponse = { accessToken: string; expiresAt: string; user: Me };

export type UserView = { id: string; name: string; email: string; role: Role; active: boolean };

export type Place = { id: number; name: string };
export type Road = { from: number; to: number; km: number };

export type MapView = {
  places: Place[];
  roads: Road[];
  order: number;
  size: number;
  maxEdges: number;
  density: number;
  densityKind: string;
};

export type RouteView = { places: number[]; distanceKm: number };
export type NetworkPart = { roads: Road[]; totalKm: number };
export type NetworkView = { prim: NetworkPart; kruskal: NetworkPart };

export type CustomerView = {
  id: number;
  name: string;
  phone: string;
  placeId: number;
  placeName: string;
  address: string;
  orderCount: number;
};

export type OrderStatus = "New" | "WithRider" | "Delivered" | "Cancelled";

export type OrderView = {
  id: number;
  createdAt: string;
  status: OrderStatus;
  customer: { id: number; name: string; phone: string };
  placeId: number;
  placeName: string;
  address: string;
  description: string;
  price: number;
  deliveryFee: number;
  total: number;
  distanceKm: number;
  prepaid: boolean;
  rider: { id: string; name: string } | null;
  collectedAmount: number | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  notDeliveredReason: string | null;
  tripStop: number | null;
};

export type Quote = { distanceKm: number; deliveryFee: number };

export type TripStop = {
  number: number;
  placeId: number;
  placeName: string;
  done: boolean;
  orders: OrderView[];
};
export type TripLeg = { from: number; to: number; places: number[]; km: number };
export type Trip = {
  id: number;
  startedAt: string;
  stops: TripStop[];
  legs: TripLeg[];
  totalKm: number;
};
export type MyTrip = { trip: Trip | null; waiting: OrderView[] };

export type HistoryDay = { date: string; orders: OrderView[]; collected: number };

export type TodayReport = {
  waiting: number;
  sentBack: number;
  withRiders: number;
  deliveredToday: number;
  riders: { id: string; name: string; inHand: number; delivered: number; collected: number }[];
};
export type RiderMoney = { id: string; name: string; delivered: number; collected: number };
export type SalesDay = { date: string; orders: number; sales: number };
```

- [ ] **Step 2: Write the failing test `frontend/src/lib/api.test.ts`**

```ts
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

  it("does not refresh when the login itself is refused", async () => {
    let refreshCalls = 0;
    api.defaults.adapter = (config) => {
      if (config.url === "/auth/refresh") refreshCalls++;
      return reply(config, 401, { status: 401, title: "Unauthorized", detail: "Wrong email or password." });
    };

    await expect(api.post("/auth/login", {})).rejects.toThrow("Wrong email or password.");
    expect(refreshCalls).toBe(0);
  });

  it("shows the detail, else the first field error, else the title", () => {
    expect(new ApiError(409, { title: "Conflict", detail: "Changed by someone else." }).message).toBe(
      "Changed by someone else.",
    );
    expect(new ApiError(400, { title: "Bad", errors: { Price: ["Price is too high."] } }).message).toBe(
      "Price is too high.",
    );
    expect(new ApiError(404, { title: "Not found" }).message).toBe("Not found");
  });
});
```

- [ ] **Step 3: Run it and see it fail**

```bash
cd /d/ds-project/frontend && npx vitest run src/lib/api.test.ts
```

Expected: FAIL, `Failed to resolve import "./api"`.

- [ ] **Step 4: Write `frontend/src/lib/api.ts`**

```ts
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
 * ponytail: two browser tabs refreshing in the same instant still race; one goes to /login.
 * Add a BroadcastChannel lock if that is ever seen.
 */
export function refreshSession() {
  refreshing ??= api
    .post<TokenResponse>("/auth/refresh")
    .then(({ data }) => {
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

  if (response.status === 401 && config && !config.retried && !NO_REFRESH.includes(config.url ?? "")) {
    try {
      await refreshSession();
    } catch {
      accessToken = null;
      sessionEnded();
      throw new ApiError(401, { title: "Your session ended. Log in again." });
    }
    return api.request({ ...config, retried: true });
  }

  throw new ApiError(response.status, toProblem(response.data));
});
```

- [ ] **Step 5: Run the test and see it pass**

```bash
cd /d/ds-project/frontend && npx vitest run src/lib/api.test.ts
```

Expected: `Tests  4 passed (4)`.

- [ ] **Step 6: Write `frontend/src/lib/auth.tsx`**

```tsx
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
```

- [ ] **Step 7: Run the whole check**

```bash
cd /d/ds-project/frontend && npm run check
```

Expected: no ESLint errors (a `react-refresh/only-export-components` warning on `auth.tsx` is fine), `tsc` silent, `Tests  7 passed (7)`.

- [ ] **Step 8: Commit**

Update `PROGRESS.md`, then:

```bash
cd /d/ds-project && git add frontend PROGRESS.md && git commit -m "Frontend: API client with in-memory token and single-flight refresh, auth provider"
```

---

### Task 3: Form rules (Yup)

**Files:**
- Create: `frontend/src/lib/schemas.ts`, `frontend/src/lib/schemas.test.ts`

**Interfaces:** `schemas.ts` exports `cleanPhone(raw)`, `firstError(schema, value): string | null`, and the schemas `loginSchema`, `changePasswordSchema`, `resetPasswordSchema`, `userSchema`, `customerSchema`, `newOrderSchema`, `editOrderSchema`, `amountSchema` (deliver and fix amount), `notDeliveredSchema`, `assignSchema`, `salesRangeSchema`. Form values are strings (inputs use `inputMode="numeric"`), and Yup's `number()` casts them; pages convert with `Number(...)` when sending.

- [ ] **Step 1: Write the failing test `frontend/src/lib/schemas.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import {
  amountSchema,
  assignSchema,
  changePasswordSchema,
  cleanPhone,
  customerSchema,
  editOrderSchema,
  firstError,
  loginSchema,
  newOrderSchema,
  notDeliveredSchema,
  resetPasswordSchema,
  salesRangeSchema,
  userSchema,
} from "./schemas";

const order = {
  placeId: "2",
  address: "Street 9, building 4",
  description: "2 pizzas",
  price: "250",
  deliveryFee: "23",
  prepaid: false,
};

describe("form rules (the server's limits)", () => {
  it("cleans a phone the way the server stores it", () => {
    expect(cleanPhone(" +20 100-123 4567 ")).toBe("201001234567");
  });

  it("login needs an email and a password", () => {
    expect(loginSchema.isValidSync({ email: "leader@wassal.test", password: "x" })).toBe(true);
    expect(loginSchema.isValidSync({ email: "leader", password: "x" })).toBe(false);
    expect(loginSchema.isValidSync({ email: "leader@wassal.test", password: "" })).toBe(false);
  });

  it("a new password follows Identity's rules, differs from the old one and is typed twice", () => {
    const ok = { currentPassword: "Start123", newPassword: "Better456", confirmPassword: "Better456" };
    expect(changePasswordSchema.isValidSync(ok)).toBe(true);
    expect(
      changePasswordSchema.isValidSync({ ...ok, newPassword: "better456", confirmPassword: "better456" }),
    ).toBe(false);
    expect(changePasswordSchema.isValidSync({ ...ok, confirmPassword: "Better457" })).toBe(false);
    expect(
      changePasswordSchema.isValidSync({ ...ok, newPassword: "Start123", confirmPassword: "Start123" }),
    ).toBe(false);
    expect(resetPasswordSchema.isValidSync({ password: "Reset123" })).toBe(true);
    expect(resetPasswordSchema.isValidSync({ password: "Short1A" })).toBe(false);
    expect(resetPasswordSchema.isValidSync({ password: "NODIGITSHERE" })).toBe(false);
  });

  it("an amount is whole pounds from 0 to 200,000", () => {
    for (const good of ["0", "150", "200000"])
      expect(amountSchema.isValidSync({ collectedAmount: good })).toBe(true);
    for (const bad of ["-1", "12.5", "200001", "abc"])
      expect(amountSchema.isValidSync({ collectedAmount: bad })).toBe(false);
  });

  it("a not-delivered reason has 3 to 200 characters after trimming", () => {
    expect(notDeliveredSchema.isValidSync({ reason: "Nobody answered" })).toBe(true);
    expect(notDeliveredSchema.isValidSync({ reason: "  ok  " })).toBe(false);
    expect(notDeliveredSchema.isValidSync({ reason: "x".repeat(201) })).toBe(false);
  });

  it("a customer has a name, a mobile, an area and an address", () => {
    const ok = { name: "Mona Ali", phone: "0100 123 4567", placeId: "3", address: "Street 5, building 2" };
    expect(customerSchema.isValidSync(ok)).toBe(true);
    expect(customerSchema.isValidSync({ ...ok, name: "M" })).toBe(false);
    expect(customerSchema.isValidSync({ ...ok, phone: "12345" })).toBe(false);
    expect(customerSchema.isValidSync({ ...ok, phone: "+20 100-123-4567-8888" })).toBe(false);
    expect(customerSchema.isValidSync({ ...ok, placeId: "" })).toBe(false);
    expect(customerSchema.isValidSync({ ...ok, placeId: "15" })).toBe(false);
    expect(customerSchema.isValidSync({ ...ok, address: "ab" })).toBe(false);
  });

  it("a new order needs the customer's name only when the mobile is new", () => {
    const known = { phone: "01001234567", customerId: 4, name: "", ...order };
    expect(newOrderSchema.isValidSync(known)).toBe(true);
    expect(newOrderSchema.isValidSync({ ...known, customerId: null })).toBe(false);
    expect(newOrderSchema.isValidSync({ ...known, customerId: null, name: "Omar Said" })).toBe(true);
  });

  it("an order's description, price and fee stay within the limits", () => {
    expect(editOrderSchema.isValidSync(order)).toBe(true);
    expect(editOrderSchema.isValidSync({ ...order, description: "   " })).toBe(false);
    expect(editOrderSchema.isValidSync({ ...order, price: "100001" })).toBe(false);
    expect(editOrderSchema.isValidSync({ ...order, deliveryFee: "10001" })).toBe(false);
    expect(editOrderSchema.isValidSync({ ...order, price: "0", prepaid: true })).toBe(true);
  });

  it("a new account has a name, an email, a role and a strong first password", () => {
    const ok = { name: "Rider Two", email: "rider2@wassal.test", role: "Rider", password: "Start123" };
    expect(userSchema.isValidSync(ok)).toBe(true);
    expect(userSchema.isValidSync({ ...ok, role: "Admin" })).toBe(false);
    expect(userSchema.isValidSync({ ...ok, password: "start123" })).toBe(false);
    expect(userSchema.isValidSync({ ...ok, email: `${"a".repeat(92)}@test.com` })).toBe(false);
  });

  it("assigning takes 1 to 50 orders and a rider", () => {
    const ids = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
    expect(assignSchema.isValidSync({ orderIds: ids(50), riderId: "r1" })).toBe(true);
    expect(firstError(assignSchema, { orderIds: [], riderId: "r1" })).toBe("Tick at least one order.");
    expect(firstError(assignSchema, { orderIds: ids(51), riderId: "r1" })).toBe(
      "Assign at most 50 orders at once.",
    );
    expect(firstError(assignSchema, { orderIds: ids(2), riderId: "" })).toBe("Choose a rider.");
    expect(firstError(assignSchema, { orderIds: ids(2), riderId: "r1" })).toBeNull();
  });

  it("a sales range runs forwards and covers at most 366 days", () => {
    expect(salesRangeSchema.isValidSync({ from: "2026-11-08", to: "2026-12-07" })).toBe(true);
    expect(salesRangeSchema.isValidSync({ from: "2025-12-07", to: "2026-12-07" })).toBe(true);
    expect(firstError(salesRangeSchema, { from: "2025-12-06", to: "2026-12-07" })).toBe(
      "Pick at most 366 days.",
    );
    expect(firstError(salesRangeSchema, { from: "2026-12-07", to: "2026-12-01" })).toBe(
      "The last day must be on or after the first.",
    );
  });
});
```

- [ ] **Step 2: Run it and see it fail**

```bash
cd /d/ds-project/frontend && npx vitest run src/lib/schemas.test.ts
```

Expected: FAIL, `Failed to resolve import "./schemas"`.

- [ ] **Step 3: Write `frontend/src/lib/schemas.ts`**

```ts
import * as yup from "yup";

// The same limits as the server (design section 4.9), so most mistakes never leave the phone.

/** Digits only: spaces, dashes and a leading + removed, as the server stores phones. */
export const cleanPhone = (raw: string) => raw.trim().replace(/[\s-]/g, "").replace(/^\+/, "");

/** The first broken rule's message, or null when the value passes. */
export function firstError(schema: { validateSync: (value: unknown) => unknown }, value: unknown) {
  try {
    schema.validateSync(value);
    return null;
  } catch (error) {
    return error instanceof yup.ValidationError ? error.message : String(error);
  }
}

const personName = yup
  .string()
  .trim()
  .min(2, "Use at least 2 characters.")
  .max(60, "Use at most 60 characters.")
  .required("Name is required.");

const email = yup
  .string()
  .trim()
  .email("Enter a valid email address.")
  .max(100, "Use at most 100 characters.")
  .required("Email is required.");

/** Identity's rules on the server: 8+ characters, an upper-case letter, a lower-case letter, a digit. */
const newPassword = yup
  .string()
  .min(8, "Use at least 8 characters.")
  .matches(/[A-Z]/, "Add an upper-case letter.")
  .matches(/[a-z]/, "Add a lower-case letter.")
  .matches(/\d/, "Add a digit.")
  .required("Password is required.");

const phone = yup
  .string()
  .required("Mobile is required.")
  .test("phone", "Enter a mobile number of 7 to 15 digits.", (value) =>
    /^\d{7,15}$/.test(cleanPhone(value ?? "")),
  );

const address = yup
  .string()
  .trim()
  .min(3, "Use at least 3 characters.")
  .max(200, "Use at most 200 characters.")
  .required("Address is required.");

const place = yup
  .number()
  .typeError("Choose an area.")
  .integer("Choose an area.")
  .min(0, "Choose an area.")
  .max(14, "Choose an area.")
  .required("Choose an area.");

const wholeEGP = (label: string, max: number) =>
  yup
    .number()
    .typeError(`${label} must be a number.`)
    .integer("Use whole pounds.")
    .min(0, `${label} cannot be negative.`)
    .max(max, `${label} can be at most ${max.toLocaleString("en-US")}.`)
    .required(`${label} is required.`);

export const loginSchema = yup.object({
  email: yup.string().trim().email("Enter a valid email address.").required("Email is required."),
  password: yup.string().required("Password is required."),
});

export const changePasswordSchema = yup.object({
  currentPassword: yup.string().required("Enter your current password."),
  newPassword: newPassword.notOneOf(
    [yup.ref("currentPassword")],
    "Choose a password different from the current one.",
  ),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref("newPassword")], "The two passwords differ.")
    .required("Type the new password again."),
});

export const resetPasswordSchema = yup.object({ password: newPassword });

export const userSchema = yup.object({
  name: personName,
  email,
  role: yup.string().oneOf(["Leader", "Rider"], "Choose a role.").required("Choose a role."),
  password: newPassword,
});

export const customerSchema = yup.object({ name: personName, phone, placeId: place, address });

const orderFields = {
  placeId: place,
  address,
  description: yup
    .string()
    .trim()
    .max(200, "Use at most 200 characters.")
    .required("Say what to deliver."),
  price: wholeEGP("The price", 100_000),
  deliveryFee: wholeEGP("The fee", 10_000),
  prepaid: yup.boolean().required(),
};

export const editOrderSchema = yup.object(orderFields);

/** customerId is set once the mobile was found; a new customer needs a name instead. */
export const newOrderSchema = yup.object({
  phone,
  customerId: yup.number().nullable().defined(),
  name: yup.string().when("customerId", {
    is: (id: number | null) => id === null,
    then: () => personName,
    otherwise: (schema) => schema.notRequired(),
  }),
  ...orderFields,
});

/** The money a rider collected: "Delivered" and the leader's "Fix amount". */
export const amountSchema = yup.object({ collectedAmount: wholeEGP("The amount", 200_000) });

export const notDeliveredSchema = yup.object({
  reason: yup
    .string()
    .trim()
    .min(3, "Write at least 3 characters.")
    .max(200, "Use at most 200 characters.")
    .required("Write why it was not delivered."),
});

export const assignSchema = yup.object({
  orderIds: yup
    .array(yup.number().required())
    .min(1, "Tick at least one order.")
    .max(50, "Assign at most 50 orders at once.")
    .required(),
  riderId: yup.string().required("Choose a rider."),
});

const DAY_MS = 86_400_000;

/** The server allows from ≤ to and at most 366 days counting both ends. */
export const salesRangeSchema = yup.object({
  from: yup.string().required("Pick the first day."),
  to: yup
    .string()
    .required("Pick the last day.")
    .test(
      "forwards",
      "The last day must be on or after the first.",
      (to, context) => !to || !context.parent.from || to >= context.parent.from,
    )
    .test(
      "length",
      "Pick at most 366 days.",
      (to, context) =>
        !to || !context.parent.from || (Date.parse(to) - Date.parse(context.parent.from)) / DAY_MS <= 365,
    ),
});
```

- [ ] **Step 4: Run the test and see it pass**

```bash
cd /d/ds-project/frontend && npx vitest run src/lib/schemas.test.ts
```

Expected: `Tests  11 passed (11)`.

- [ ] **Step 5: Run the whole check**

```bash
cd /d/ds-project/frontend && npm run check
```

Expected: no ESLint errors, `tsc` silent, `Tests  18 passed (18)`.

- [ ] **Step 6: Commit**

Update `PROGRESS.md`, then:

```bash
cd /d/ds-project && git add frontend PROGRESS.md && git commit -m "Frontend: Yup rules for every form, matching the server's limits"
```

---

### Task 4: Shell, guards, login and change password

**Files:**
- Create: `frontend/src/components/app/field.tsx`, `frontend/src/components/app/auth-card.tsx`, `frontend/src/components/app/guard.tsx`, `frontend/src/components/app/shell.tsx`, `frontend/src/pages/login.tsx`, `frontend/src/pages/change-password.tsx`
- Replace: `frontend/src/App.tsx`

**Interfaces:**
- `field.tsx`: `Field({form, name, label, children})` (the input inside must have `id={name}`), `selectClass`, `PlaceOptions({places})`, `DialogButtons({onClose, loading, label})`.
- `guard.tsx`: `Guard({role, children})`, `Home()`.
- `shell.tsx`: `Shell()` (layout route with `<Outlet/>`).
- `App.tsx`: routes; later tasks insert their routes above the markers `{/* Rider pages */}` and `{/* Leader pages */}`, and their imports below `// Page imports`.

- [ ] **Step 1: Write `frontend/src/components/app/field.tsx`**

```tsx
import type { FormikErrors, FormikTouched } from "formik";
import type { ReactNode } from "react";
import { FieldError, SubmitButton } from "@/components/app/common";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { Place } from "@/lib/types";

/** HHMS's Input look, for native selects. */
export const selectClass =
  "h-11 w-full rounded-xl border border-border-strong bg-white px-4 text-sm text-foreground shadow-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10";

type FormLike<T> = { values: T; touched: FormikTouched<T>; errors: FormikErrors<T> };

/** A label, the input given as children (its id must be `name`), and the error once touched. */
export function Field<T>({
  form,
  name,
  label,
  children,
}: {
  form: FormLike<T>;
  name: keyof T & string;
  label: string;
  children: ReactNode;
}) {
  const error = form.touched[name] ? form.errors[name] : undefined;
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      {children}
      <FieldError messages={typeof error === "string" ? [error] : undefined} />
    </div>
  );
}

/** The areas as <option>s, in id order, so the shop comes first. */
export function PlaceOptions({ places }: { places: Place[] }) {
  return (
    <>
      {places.map((place) => (
        <option key={place.id} value={place.id}>
          {place.name}
        </option>
      ))}
    </>
  );
}

/** "Back" and the submit button at the bottom of a dialog's form. */
export function DialogButtons({
  onClose,
  loading,
  label,
}: {
  onClose: () => void;
  loading: boolean;
  label: string;
}) {
  return (
    <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
      <Button type="button" variant="outline" onClick={onClose}>
        Back
      </Button>
      <SubmitButton type="submit" loading={loading}>
        {label}
      </SubmitButton>
    </div>
  );
}
```

- [ ] **Step 2: Write `frontend/src/components/app/auth-card.tsx`**

```tsx
import { Truck } from "lucide-react";
import type { ReactNode } from "react";
import { Panel } from "@/components/app/common";

/** The centred card of the login and change-password pages. */
export function AuthCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <Truck className="size-5" aria-hidden />
          </span>
          <span className="text-2xl font-semibold">Wassal</span>
        </div>
        <Panel className="p-6 sm:p-8">
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p>
          <div className="mt-6">{children}</div>
        </Panel>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Write `frontend/src/components/app/guard.tsx`**

```tsx
import { ShieldX } from "lucide-react";
import type { ReactNode } from "react";
import { Link, Navigate } from "react-router-dom";
import { SkeletonRows } from "@/components/app/common";
import { buttonVariants } from "@/components/ui/button";
import { LANDING, useAuth } from "@/lib/auth";
import type { Role } from "@/lib/types";

const Waiting = () => <SkeletonRows rows={6} className="mx-auto max-w-3xl pt-16" />;

/** Lets a page through only for a logged-in user of this role who has chosen their own password. */
export function Guard({ role, children }: { role: Role; children: ReactNode }) {
  const { user, ready } = useAuth();
  if (!ready) return <Waiting />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.mustChangePassword) return <Navigate to="/change-password" replace />;
  if (user.role !== role) return <NotAllowed home={LANDING[user.role]} />;
  return children;
}

/** "/" sends each user to their own first page. */
export function Home() {
  const { user, ready } = useAuth();
  if (!ready) return <Waiting />;
  if (!user) return <Navigate to="/login" replace />;
  return (
    <Navigate to={user.mustChangePassword ? "/change-password" : LANDING[user.role]} replace />
  );
}

function NotAllowed({ home }: { home: string }) {
  return (
    <div className="mx-auto mt-24 max-w-md px-4 text-center">
      <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-destructive-tint text-destructive">
        <ShieldX className="size-6" aria-hidden />
      </span>
      <h1 className="mt-4 text-2xl font-semibold">This page is not for your account</h1>
      <p className="mt-2 text-sm text-muted-foreground">Ask your leader if you think you need it.</p>
      <Link to={home} className={buttonVariants({ className: "mt-6" })}>
        Back to my pages
      </Link>
    </div>
  );
}
```

- [ ] **Step 4: Write `frontend/src/components/app/shell.tsx`**

```tsx
import {
  ClipboardList,
  History as HistoryIcon,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Menu,
  Navigation,
  Send,
  TrendingUp,
  Truck,
  User,
  UserCog,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/utils";

type NavItem = { to: string; label: string; icon: LucideIcon };

const NAV: Record<Role, NavItem[]> = {
  Rider: [
    { to: "/trip", label: "My trip", icon: Navigation },
    { to: "/history", label: "History", icon: HistoryIcon },
    { to: "/account", label: "Account", icon: User },
  ],
  Leader: [
    { to: "/today", label: "Today", icon: LayoutDashboard },
    { to: "/orders", label: "Orders", icon: ClipboardList },
    { to: "/assign", label: "Assign", icon: Send },
    { to: "/customers", label: "Customers", icon: Users },
    { to: "/reports", label: "Reports", icon: TrendingUp },
    { to: "/map", label: "Map", icon: MapIcon },
    { to: "/accounts", label: "Accounts", icon: UserCog },
  ],
};

function Brand({ onClick }: { onClick?: (() => void) | undefined }) {
  return (
    <Link to="/" onClick={onClick} className="flex items-center gap-3">
      <span className="flex size-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
        <Truck className="size-5" aria-hidden />
      </span>
      <span>
        <span className="block text-lg font-semibold leading-tight">Wassal</span>
        <span className="block text-xs text-muted-foreground">Deliveries in Hurghada</span>
      </span>
    </Link>
  );
}

function NavMenu({ onNavigate }: { onNavigate: () => void }) {
  const { user, logout } = useAuth();
  if (!user) return null;
  return (
    <div className="flex flex-1 flex-col">
      <nav aria-label="Main" className="flex-1 space-y-1">
        {NAV[user.role].map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                isActive
                  ? "bg-primary-tint text-primary"
                  : "text-fg-secondary hover:bg-slate-50 hover:text-foreground",
              )
            }
          >
            <Icon className="size-[18px]" aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-6 border-t border-border pt-4">
        <p className="truncate text-sm font-semibold">{user.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {user.role} · {user.email}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link
            to="/change-password"
            onClick={onNavigate}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <KeyRound aria-hidden /> Password
          </Link>
          <Button variant="ghost" size="sm" onClick={() => void logout()}>
            <LogOut aria-hidden /> Log out
          </Button>
        </div>
      </div>
    </div>
  );
}

/** The frame of every page after login: a sidebar on a computer, a menu button and side menu on a phone. */
export function Shell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="min-h-dvh">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[272px] flex-col gap-8 border-r border-border bg-white px-4 py-6 lg:flex">
        <Brand />
        <NavMenu onNavigate={closeMenu} />
      </aside>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div aria-hidden className="absolute inset-0 bg-slate-950/40" onClick={closeMenu} />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col gap-8 bg-white px-4 py-6 shadow-2xl">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close menu"
              className="absolute right-2 top-2"
              onClick={closeMenu}
            >
              <X aria-hidden />
            </Button>
            <Brand onClick={closeMenu} />
            <NavMenu onNavigate={closeMenu} />
          </div>
        </div>
      )}

      <div className="lg:pl-[272px]">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <Brand />
          <Button
            variant="outline"
            size="icon"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <Menu aria-hidden />
          </Button>
        </header>
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Write `frontend/src/pages/login.tsx`**

```tsx
import { useFormik } from "formik";
import { useState } from "react";
import { Navigate } from "react-router-dom";
import { toast } from "sonner";
import { AuthCard } from "@/components/app/auth-card";
import { InlineAlert, SubmitButton } from "@/components/app/common";
import { Field } from "@/components/app/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { ApiError, errorMessage } from "@/lib/api";
import { LANDING, useAuth } from "@/lib/auth";
import { loginSchema } from "@/lib/schemas";

export function LoginPage() {
  const { user, ready, login } = useAuth();
  const [refused, setRefused] = useState<string | null>(null);
  const form = useFormik({
    initialValues: { email: "", password: "" },
    validationSchema: loginSchema,
    onSubmit: async ({ email, password }) => {
      setRefused(null);
      try {
        await login(email.trim(), password);
      } catch (error) {
        // 401: wrong email or password, or a disabled account. The server's words are shown as is.
        if (error instanceof ApiError && error.status === 401) setRefused(error.message);
        else toast.error(errorMessage(error));
      }
    },
  });

  if (ready && user)
    return (
      <Navigate to={user.mustChangePassword ? "/change-password" : LANDING[user.role]} replace />
    );

  return (
    <AuthCard title="Log in" description="Use the email and password your leader gave you.">
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        {refused && <InlineAlert tone="danger" title={refused} />}
        <Field form={form} name="email" label="Email">
          <Input id="email" type="email" autoComplete="username" {...form.getFieldProps("email")} />
        </Field>
        <Field form={form} name="password" label="Password">
          <PasswordInput
            id="password"
            autoComplete="current-password"
            {...form.getFieldProps("password")}
          />
        </Field>
        <SubmitButton type="submit" className="w-full" loading={form.isSubmitting}>
          Log in
        </SubmitButton>
      </form>
    </AuthCard>
  );
}
```

- [ ] **Step 6: Write `frontend/src/pages/change-password.tsx`**

```tsx
import { useFormik } from "formik";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { AuthCard } from "@/components/app/auth-card";
import { SkeletonRows, SubmitButton } from "@/components/app/common";
import { Field } from "@/components/app/field";
import { Button, buttonVariants } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { api, errorMessage } from "@/lib/api";
import { LANDING, useAuth } from "@/lib/auth";
import { changePasswordSchema } from "@/lib/schemas";
import type { TokenResponse } from "@/lib/types";

export function ChangePasswordPage() {
  const { user, ready, startSession, logout } = useAuth();
  const navigate = useNavigate();
  const form = useFormik({
    initialValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
    validationSchema: changePasswordSchema,
    onSubmit: async ({ currentPassword, newPassword }) => {
      try {
        // The server clears "must change", logs out every other device and returns a fresh pair.
        const { data } = await api.post<TokenResponse>("/auth/change-password", {
          currentPassword,
          newPassword,
        });
        startSession(data);
        toast.success("Password changed.");
        navigate(LANDING[data.user.role], { replace: true });
      } catch (error) {
        toast.error(errorMessage(error));
      }
    },
  });

  if (!ready) return <SkeletonRows rows={4} className="mx-auto max-w-md pt-24" />;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <AuthCard
      title="Change your password"
      description={
        user.mustChangePassword
          ? "Your account was set up by someone else, so choose your own password before you start."
          : "Other devices you use will need to log in again."
      }
    >
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        <Field
          form={form}
          name="currentPassword"
          label={user.mustChangePassword ? "Password you were given" : "Current password"}
        >
          <PasswordInput
            id="currentPassword"
            autoComplete="current-password"
            {...form.getFieldProps("currentPassword")}
          />
        </Field>
        <Field form={form} name="newPassword" label="New password">
          <PasswordInput
            id="newPassword"
            autoComplete="new-password"
            {...form.getFieldProps("newPassword")}
          />
        </Field>
        <p className="-mt-2 text-xs text-muted-foreground">
          At least 8 characters, with an upper-case letter, a lower-case letter and a digit.
        </p>
        <Field form={form} name="confirmPassword" label="New password again">
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            {...form.getFieldProps("confirmPassword")}
          />
        </Field>
        <SubmitButton type="submit" className="w-full" loading={form.isSubmitting}>
          Change password
        </SubmitButton>
        {user.mustChangePassword ? (
          <Button type="button" variant="ghost" className="w-full" onClick={() => void logout()}>
            Log out
          </Button>
        ) : (
          <Link
            to={LANDING[user.role]}
            className={buttonVariants({ variant: "ghost", className: "w-full" })}
          >
            Back
          </Link>
        )}
      </form>
    </AuthCard>
  );
}
```

- [ ] **Step 7: Replace `frontend/src/App.tsx`**

```tsx
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import { toast } from "sonner";
import { Guard, Home } from "@/components/app/guard";
import { Shell } from "@/components/app/shell";
import { buttonVariants } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { ApiError, errorMessage } from "@/lib/api";
import { AuthProvider } from "@/lib/auth";
import { ChangePasswordPage } from "@/pages/change-password";
import { LoginPage } from "@/pages/login";
// Page imports

// The same message twice (a failing refetch every 30 s) updates one toast instead of stacking.
const showError = (error: unknown) => {
  const message = errorMessage(error);
  toast.error(message, { id: message });
};

const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: showError }),
  mutationCache: new MutationCache({
    onError: showError,
    // Any change can move numbers on other pages, so every page reloads its data after one.
    onSuccess: () => queryClient.invalidateQueries(),
  }),
  defaultOptions: {
    queries: {
      refetchInterval: 30_000,
      refetchOnWindowFocus: true,
      // A 4xx will not get better by asking again; network and server errors might.
      retry: (failures, error) =>
        !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failures < 3,
    },
  },
});

function NotFound() {
  return (
    <div className="mx-auto mt-24 max-w-md px-4 text-center">
      <h1 className="text-3xl font-semibold">Page not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">The link may be old or mistyped.</p>
      <Link to="/" className={buttonVariants({ className: "mt-6" })}>
        Go to my pages
      </Link>
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/change-password" element={<ChangePasswordPage />} />
            <Route path="/" element={<Home />} />
            <Route
              element={
                <Guard role="Rider">
                  <Shell />
                </Guard>
              }
            >
              {/* Rider pages */}
            </Route>
            <Route
              element={
                <Guard role="Leader">
                  <Shell />
                </Guard>
              }
            >
              {/* Leader pages */}
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
        <Toaster position="top-center" closeButton richColors />
      </AuthProvider>
    </QueryClientProvider>
  );
}
```

- [ ] **Step 8: Run the whole check**

```bash
cd /d/ds-project/frontend && npm run check
```

Expected: no ESLint errors, `tsc` silent, `Tests  18 passed (18)`. If `tsc` rejects `<Field form={form} ...>` (a Formik typing mismatch), the fix is in `FormLike` only; do not loosen the tsconfig.

- [ ] **Step 9: Try it against the backend (skip if the backend is not running yet)**

With the backend on 5250 (`cd /d/ds-project/backend && dotnet run`) run `cd /d/ds-project/frontend && npm run dev` and open `http://localhost:5174`.

Expected: `/` goes to `/login`; a wrong password shows the server's red message; the first leader's login (Seif types it) goes to `/change-password`; after changing it the page goes to `/today`, which shows "Page not found" inside no shell yet (Today arrives in Task 9). Reloading the page keeps the leader logged in (the refresh cookie). "Log out" in the side menu is reachable once a leader page exists.

- [ ] **Step 10: Commit**

Update `PROGRESS.md`, then:

```bash
cd /d/ds-project && git add frontend PROGRESS.md && git commit -m "Frontend: shell, role guards, login and change password"
```

---

### Task 5: Map layout, CityMap and shared page pieces

**Files:**
- Create: `frontend/src/lib/map-layout.ts`, `frontend/src/lib/map-layout.test.ts`, `frontend/src/components/app/city-map.tsx`, `frontend/src/lib/queries.ts`, `frontend/src/components/app/loading.tsx`, `frontend/src/components/app/table.tsx`

**Interfaces:**
- `map-layout.ts`: `PLACE_POSITIONS: Record<number, {x, y}>`, `MAP_SIZE`, `SEA_PATH`, `roadKey(a, b)`, `routeRoads(places: number[]): string[]`, `roadKeys(roads: Road[]): string[]`.
- `city-map.tsx`: `CityMap({places, roads, highlight?: string[], stops?: MapStop[], className?})`, `type MapStop = {placeId, number, done}`.
- `queries.ts`: `usersQuery`, `myTripQuery`, `todayQuery` (shared query options), `useMapData()`, `useRiders()` (every account with role Rider, active or not).
- `loading.tsx`: `Loading({query, children: (data) => ReactNode})`.
- `table.tsx`: `Table({head, children})`, `Th`, `Td` (both take `right` for numbers, plus any `<th>`/`<td>` prop).

- [ ] **Step 1: Write the failing test `frontend/src/lib/map-layout.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { PLACE_POSITIONS, roadKey, roadKeys, routeRoads } from "./map-layout";

describe("map layout", () => {
  it("turns a route into the roads it walks", () => {
    expect(routeRoads([0, 1, 2])).toEqual(["0-1", "1-2"]);
  });

  it("names a road the same whichever way it is walked", () => {
    expect(routeRoads([3, 0])).toEqual(["0-3"]);
    expect(roadKey(14, 2)).toBe(roadKey(2, 14));
    expect(roadKeys([{ from: 10, to: 2, km: 1 }])).toEqual(["2-10"]);
  });

  it("gives no roads for a route of one area or none", () => {
    expect(routeRoads([5])).toEqual([]);
    expect(routeRoads([])).toEqual([]);
  });

  it("draws a whole trip from its legs", () => {
    const legs = [{ places: [0, 1] }, { places: [1, 2, 10] }, { places: [10, 2, 14, 0] }];
    expect(legs.flatMap((leg) => routeRoads(leg.places))).toEqual([
      "0-1",
      "1-2",
      "2-10",
      "2-10",
      "2-14",
      "0-14",
    ]);
  });

  it("has a position for each of the 15 areas", () => {
    for (let id = 0; id <= 14; id++) expect(PLACE_POSITIONS[id]).toBeDefined();
  });
});
```

- [ ] **Step 2: Run it and see it fail**

```bash
cd /d/ds-project/frontend && npx vitest run src/lib/map-layout.test.ts
```

Expected: FAIL, `Failed to resolve import "./map-layout"`.

- [ ] **Step 3: Write `frontend/src/lib/map-layout.ts`**

```ts
import type { Road } from "./types";

export const MAP_SIZE = { width: 520, height: 800 };

/**
 * Where each area is drawn, by place id. A diagram of Hurghada, not a real map: El Gouna in the
 * north (top), Makadi in the south (bottom), the Red Sea on the east (right).
 */
export const PLACE_POSITIONS: Readonly<Record<number, { x: number; y: number }>> = {
  8: { x: 150, y: 60 }, // El Gouna
  7: { x: 210, y: 190 }, // El Ahyaa
  0: { x: 300, y: 255 }, // Shop
  1: { x: 345, y: 305 }, // El Dahar
  14: { x: 250, y: 320 }, // El Helal
  10: { x: 425, y: 365 }, // Marina
  2: { x: 340, y: 385 }, // Sakkala
  3: { x: 280, y: 445 }, // El Kawther
  9: { x: 160, y: 450 }, // Mubarak 6
  4: { x: 395, y: 480 }, // El Mamsha
  6: { x: 225, y: 525 }, // Airport
  5: { x: 105, y: 565 }, // Hurghada University
  11: { x: 300, y: 605 }, // Senzo Mall
  12: { x: 360, y: 690 }, // Sahl Hasheesh
  13: { x: 330, y: 760 }, // Makadi
};

/** The Red Sea along the east side. */
export const SEA_PATH = "M 440 0 L 480 300 L 455 520 L 420 800 L 520 800 L 520 0 Z";

/** One key per road, the same whichever way it is walked. */
export const roadKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

/** The roads a route walks, from its list of areas: [0, 1, 2] walks 0-1 then 1-2. */
export function routeRoads(places: number[]) {
  return places.slice(1).map((place, i) => roadKey(places[i]!, place));
}

/** The keys of a list of roads, for the cheapest-network drawing. */
export const roadKeys = (roads: Road[]) => roads.map((road) => roadKey(road.from, road.to));
```

- [ ] **Step 4: Run the test and see it pass**

```bash
cd /d/ds-project/frontend && npx vitest run src/lib/map-layout.test.ts
```

Expected: `Tests  5 passed (5)`.

- [ ] **Step 5: Write `frontend/src/components/app/city-map.tsx`**

```tsx
import { MAP_SIZE, PLACE_POSITIONS, SEA_PATH, roadKey } from "@/lib/map-layout";
import type { Place, Road } from "@/lib/types";
import { cn } from "@/lib/utils";

export type MapStop = { placeId: number; number: number; done: boolean };

/**
 * Our map of Hurghada as plain SVG. Highlighted roads are drawn thick in the primary colour; stops
 * carry their number, done ones grey; the shop is amber.
 */
export function CityMap({
  places,
  roads,
  highlight = [],
  stops = [],
  className,
}: {
  places: Place[];
  roads: Road[];
  highlight?: string[] | undefined;
  stops?: MapStop[] | undefined;
  className?: string | undefined;
}) {
  const lit = new Set(highlight);
  const stopAt = new Map(stops.map((stop) => [stop.placeId, stop]));

  return (
    <svg
      viewBox={`0 0 ${MAP_SIZE.width} ${MAP_SIZE.height}`}
      className={cn("h-auto w-full", className)}
      role="img"
      aria-label="Map of the delivery areas of Hurghada"
    >
      <path d={SEA_PATH} className="fill-sky-100" />
      <text
        x={497}
        y={400}
        transform="rotate(90 497 400)"
        textAnchor="middle"
        className="fill-sky-600 text-[13px] font-medium tracking-[0.3em]"
      >
        RED SEA
      </text>

      {roads.map((road) => {
        const a = PLACE_POSITIONS[road.from];
        const b = PLACE_POSITIONS[road.to];
        if (!a || !b) return null;
        const on = lit.has(roadKey(road.from, road.to));
        return (
          <g key={roadKey(road.from, road.to)}>
            <line
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              className={on ? "stroke-primary" : "stroke-slate-300"}
              strokeWidth={on ? 6 : 2.5}
              strokeLinecap="round"
            />
            <text
              x={(a.x + b.x) / 2}
              y={(a.y + b.y) / 2}
              dy={4}
              textAnchor="middle"
              paintOrder="stroke"
              className={cn(
                "stroke-white text-[11px] [stroke-width:4px]",
                on ? "fill-primary font-semibold" : "fill-slate-500",
              )}
            >
              {road.km}
            </text>
          </g>
        );
      })}

      {places.map((place) => {
        const at = PLACE_POSITIONS[place.id];
        if (!at) return null;
        const stop = stopAt.get(place.id);
        const shop = place.id === 0;
        const big = shop || stop !== undefined;
        return (
          <g key={place.id}>
            <circle
              cx={at.x}
              cy={at.y}
              r={big ? 15 : 9}
              strokeWidth={big ? 0 : 2}
              className={cn(
                "stroke-slate-600",
                shop
                  ? "fill-amber-500"
                  : stop
                    ? stop.done
                      ? "fill-slate-400"
                      : "fill-primary"
                    : "fill-white",
              )}
            />
            {stop && (
              <text
                x={at.x}
                y={at.y}
                dy={5}
                textAnchor="middle"
                className="fill-white text-[13px] font-bold"
              >
                {stop.number}
              </text>
            )}
            <text
              x={at.x}
              y={at.y + 30}
              textAnchor="middle"
              paintOrder="stroke"
              className={cn(
                "stroke-white text-[13px] [stroke-width:4px]",
                shop ? "fill-amber-700 font-semibold" : "fill-slate-700",
              )}
            >
              {place.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
```

- [ ] **Step 6: Write `frontend/src/lib/queries.ts`**

```ts
import { queryOptions, useQuery } from "@tanstack/react-query";
import { get } from "./api";
import type { MapView, MyTrip, TodayReport, UserView } from "./types";

/** Every account. The Accounts page shows them; the rider pickers filter them. */
export const usersQuery = queryOptions({
  queryKey: ["users"],
  queryFn: () => get<UserView[]>("/users"),
});

/** The rider's trip and waiting orders. The trip page and the "new order" toast share it. */
export const myTripQuery = queryOptions({
  queryKey: ["my-trip"],
  queryFn: () => get<MyTrip>("/my/trip"),
});

/** The leader's day. The Today page and the "sent back" toast share it. */
export const todayQuery = queryOptions({
  queryKey: ["reports", "today"],
  queryFn: () => get<TodayReport>("/reports/today"),
});

/** The city map never changes while the app runs, so it is fetched once. */
export const useMapData = () =>
  useQuery({
    queryKey: ["map"],
    queryFn: () => get<MapView>("/map"),
    staleTime: Infinity,
    refetchInterval: false,
  });

/** Every rider account, active or disabled (filters need old riders too). */
export const useRiders = () =>
  useQuery({ ...usersQuery, select: (users) => users.filter((u) => u.role === "Rider") });
```

- [ ] **Step 7: Write `frontend/src/components/app/loading.tsx`**

```tsx
import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { EmptyState, SkeletonRows } from "@/components/app/common";
import { errorMessage } from "@/lib/api";

/** Skeletons while a query loads, its error when there is nothing to show, else the page. */
export function Loading<T>({
  query,
  children,
}: {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
}) {
  // Data already shown stays on screen when a background refetch fails; the toast says why.
  if (query.data !== undefined) return children(query.data);
  if (query.isError)
    return <EmptyState title="Could not load this" description={errorMessage(query.error)} />;
  return <SkeletonRows />;
}
```

- [ ] **Step 8: Write `frontend/src/components/app/table.tsx`**

```tsx
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A plain table that scrolls sideways on a phone. */
export function Table({ head, children }: { head: ReactNode; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b border-border bg-slate-50/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
          <tr>{head}</tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
    </div>
  );
}

export function Th({ right, className, ...props }: ComponentProps<"th"> & { right?: boolean }) {
  return <th className={cn("px-4 py-3 font-medium", right && "text-right", className)} {...props} />;
}

export function Td({ right, className, ...props }: ComponentProps<"td"> & { right?: boolean }) {
  return (
    <td className={cn("px-4 py-3 align-top", right && "text-right tnum", className)} {...props} />
  );
}
```

- [ ] **Step 9: Run the whole check**

```bash
cd /d/ds-project/frontend && npm run check
```

Expected: no ESLint errors, `tsc` silent, `Tests  23 passed (23)`.

- [ ] **Step 10: Commit**

Update `PROGRESS.md`, then:

```bash
cd /d/ds-project && git add frontend PROGRESS.md && git commit -m "Frontend: SVG city map with its layout, shared queries, loading and table pieces"
```

---

### Task 6: Leader: Map page

**Files:**
- Create: `frontend/src/pages/leader/map.tsx`
- Modify: `frontend/src/App.tsx` (route `/map`)

**Interfaces:** `MapPage()`. Calls `GET /map` (through `useMapData`), `GET /map/route?from=&to=`, `GET /map/network`.

- [ ] **Step 1: Write `frontend/src/pages/leader/map.tsx`**

```tsx
import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { CityMap } from "@/components/app/city-map";
import { PageHeader, Panel, SkeletonRows } from "@/components/app/common";
import { PlaceOptions, selectClass } from "@/components/app/field";
import { Loading } from "@/components/app/loading";
import { Label } from "@/components/ui/label";
import { errorMessage, get } from "@/lib/api";
import { roadKeys, routeRoads } from "@/lib/map-layout";
import { useMapData } from "@/lib/queries";
import type { MapView, NetworkView, RouteView } from "@/lib/types";
import { cn } from "@/lib/utils";

type Tab = "graph" | "route" | "network";

const TABS: [Tab, string][] = [
  ["graph", "Map"],
  ["route", "Shortest route"],
  ["network", "Cheapest network"],
];

export function MapPage() {
  const map = useMapData();
  const [tab, setTab] = useState<Tab>("graph");

  return (
    <>
      <PageHeader
        title="Map"
        description="Hurghada as a graph: the areas are its vertices and the roads its edges, weighted in km."
      />
      <div
        role="tablist"
        aria-label="Map views"
        className="mb-6 inline-flex flex-wrap gap-1 rounded-xl border border-border bg-white p-1"
      >
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn(
              "rounded-lg px-4 py-2 text-sm font-medium transition",
              tab === id ? "bg-primary text-primary-foreground" : "text-fg-secondary hover:bg-slate-50",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <Loading query={map}>
        {(data) =>
          tab === "graph" ? (
            <GraphTab map={data} />
          ) : tab === "route" ? (
            <RouteTab map={data} />
          ) : (
            <NetworkTab map={data} />
          )
        }
      </Loading>
    </>
  );
}

function TwoColumns({ side, map }: { side: ReactNode; map: ReactNode }) {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)]">
      <div className="space-y-6">{side}</div>
      <Panel className="p-3">{map}</Panel>
    </div>
  );
}

function GraphTab({ map }: { map: MapView }) {
  const facts: [string, string][] = [
    ["Order (areas)", String(map.order)],
    ["Size (roads)", String(map.size)],
    ["Most roads possible", String(map.maxEdges)],
    ["Density", map.density.toFixed(3)],
  ];
  return (
    <TwoColumns
      side={
        <Panel className="p-6">
          <dl className="grid grid-cols-2 gap-5">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="mt-1 text-3xl font-semibold tnum">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 text-sm leading-6 text-fg-secondary">
            Density is the size divided by the most roads possible, n(n − 1) / 2. This map is{" "}
            <strong>{map.densityKind.toLowerCase()}</strong>.
          </p>
        </Panel>
      }
      map={<CityMap places={map.places} roads={map.roads} />}
    />
  );
}

function RouteTab({ map }: { map: MapView }) {
  const [from, setFrom] = useState("0");
  const [to, setTo] = useState("13");
  const route = useQuery({
    queryKey: ["route", from, to],
    queryFn: () => get<RouteView>("/map/route", { from, to }),
    enabled: from !== to,
    staleTime: Infinity,
    refetchInterval: false,
  });
  const name = (id: number) => map.places.find((p) => p.id === id)?.name ?? `Area ${id}`;
  const shown = from !== to ? route.data : undefined;

  return (
    <TwoColumns
      side={
        <Panel className="space-y-5 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="route-from">From</Label>
              <select
                id="route-from"
                className={selectClass}
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              >
                <PlaceOptions places={map.places} />
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="route-to">To</Label>
              <select
                id="route-to"
                className={selectClass}
                value={to}
                onChange={(e) => setTo(e.target.value)}
              >
                <PlaceOptions places={map.places} />
              </select>
            </div>
          </div>
          {from === to ? (
            <p className="text-sm text-muted-foreground">Pick two different areas.</p>
          ) : route.isError ? (
            <p className="text-sm text-destructive">{errorMessage(route.error)}</p>
          ) : shown ? (
            <div>
              <p className="text-4xl font-semibold tnum">{shown.distanceKm} km</p>
              <p className="mt-2 text-sm leading-6 text-fg-secondary">
                {shown.places.map(name).join(" → ")}
              </p>
              <p className="mt-3 text-xs text-muted-foreground">Found with Dijkstra's algorithm.</p>
            </div>
          ) : (
            <SkeletonRows rows={2} className="p-0" />
          )}
        </Panel>
      }
      map={
        <CityMap
          places={map.places}
          roads={map.roads}
          highlight={shown ? routeRoads(shown.places) : []}
        />
      }
    />
  );
}

function NetworkTab({ map }: { map: MapView }) {
  const network = useQuery({
    queryKey: ["network"],
    queryFn: () => get<NetworkView>("/map/network"),
    staleTime: Infinity,
    refetchInterval: false,
  });
  const [shown, setShown] = useState<"prim" | "kruskal">("prim");

  return (
    <Loading query={network}>
      {(data) => (
        <TwoColumns
          side={
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                {(["prim", "kruskal"] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={shown === key}
                    onClick={() => setShown(key)}
                    className={cn(
                      "rounded-2xl border bg-white p-5 text-left shadow-sm transition",
                      shown === key
                        ? "border-primary ring-4 ring-primary/10"
                        : "border-border hover:border-primary/40",
                    )}
                  >
                    <p className="text-sm text-muted-foreground">
                      {key === "prim" ? "Prim, from the shop" : "Kruskal"}
                    </p>
                    <p className="mt-1 text-3xl font-semibold tnum">{data[key].totalKm} km</p>
                    <p className="mt-1 text-xs text-muted-foreground">{data[key].roads.length} roads</p>
                  </button>
                ))}
              </div>
              <p className="text-sm leading-6 text-fg-secondary">
                Both find a minimum spanning tree: the shortest set of roads that still joins every
                area. The totals always match; the roads can differ when two roads are equally long.
              </p>
            </>
          }
          map={<CityMap places={map.places} roads={map.roads} highlight={roadKeys(data[shown].roads)} />}
        />
      )}
    </Loading>
  );
}
```

- [ ] **Step 2: Add the route**

In `frontend/src/App.tsx` add below `// Page imports`:

```tsx
import { MapPage } from "@/pages/leader/map";
```

and replace `{/* Leader pages */}` with:

```tsx
              <Route path="/map" element={<MapPage />} />
              {/* Leader pages */}
```

- [ ] **Step 3: Run the whole check**

```bash
cd /d/ds-project/frontend && npm run check
```

Expected: no ESLint errors, `tsc` silent, `Tests  23 passed (23)`.

- [ ] **Step 4: Look at it (needs the backend on 5250)**

`npm run dev`, log in as the leader, open `http://localhost:5174/map`.

Expected: Map tab shows order 15, size 22, max 105, density 0.210 and the 15 areas with El Gouna at the top, Makadi at the bottom, the sea on the right and the shop in amber; no label overlaps a circle. Shortest route opens on Shop → Makadi: 41 km, the roads drawn thick. Cheapest network: Prim and Kruskal both 76 km and 14 roads; clicking a card switches the drawing.

- [ ] **Step 5: Commit**

Update `PROGRESS.md`, then:

```bash
cd /d/ds-project && git add frontend PROGRESS.md && git commit -m "Frontend: leader map page (graph facts, shortest route, cheapest network)"
```

---

### Task 7: Rider: Trip page and the two dialogs

**Files:**
- Create: `frontend/src/pages/rider/order-dialogs.tsx`, `frontend/src/pages/rider/trip.tsx`
- Modify: `frontend/src/App.tsx` (route `/trip`)

**Interfaces:**
- `order-dialogs.tsx`: `DeliverDialog({order, onClose})` → `POST /my/orders/{id}/deliver {collectedAmount}`; `NotDeliveredDialog({order, onClose})` → `POST /my/orders/{id}/not-delivered {reason}`. Each is mounted only while open, so its form starts fresh every time.
- `trip.tsx`: `TripPage()`. Reads `GET /my/trip` (`myTripQuery`), starts a trip with `POST /my/trip`.

- [ ] **Step 1: Write `frontend/src/pages/rider/order-dialogs.tsx`**

```tsx
import { useMutation } from "@tanstack/react-query";
import { useFormik } from "formik";
import { toast } from "sonner";
import { SubmitButton } from "@/components/app/common";
import { DialogButtons, Field } from "@/components/app/field";
import { Modal } from "@/components/app/modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { fmtEGP } from "@/lib/format";
import { amountSchema, notDeliveredSchema } from "@/lib/schemas";
import type { OrderView } from "@/lib/types";

/** "Delivered": the total is filled in and can be changed. A prepaid order collects nothing. */
export function DeliverDialog({ order, onClose }: { order: OrderView; onClose: () => void }) {
  const deliver = useMutation({
    mutationFn: (collectedAmount: number) =>
      api.post(`/my/orders/${order.id}/deliver`, { collectedAmount }),
    onSuccess: () => {
      toast.success(`Delivered to ${order.customer.name}.`);
      onClose();
    },
  });
  const form = useFormik({
    initialValues: { collectedAmount: String(order.total) },
    validationSchema: amountSchema,
    onSubmit: ({ collectedAmount }) => deliver.mutate(Number(collectedAmount)),
  });

  return (
    <Modal open onOpenChange={onClose} title={`Delivered to ${order.customer.name}`}>
      {order.prepaid ? (
        <>
          <p className="text-xl font-semibold">Prepaid: collect nothing.</p>
          <p className="mt-1 text-sm text-muted-foreground">{order.description}</p>
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={onClose}>
              Back
            </Button>
            <SubmitButton loading={deliver.isPending} onClick={() => deliver.mutate(0)}>
              Confirm delivered
            </SubmitButton>
          </div>
        </>
      ) : (
        <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {order.description} · price {fmtEGP(order.price)} + delivery {fmtEGP(order.deliveryFee)}
          </p>
          <Field form={form} name="collectedAmount" label="Money collected (EGP)">
            <Input
              id="collectedAmount"
              inputMode="numeric"
              autoFocus
              className="h-14 text-2xl font-semibold tnum"
              {...form.getFieldProps("collectedAmount")}
            />
          </Field>
          <DialogButtons onClose={onClose} loading={deliver.isPending} label="Confirm delivered" />
        </form>
      )}
    </Modal>
  );
}

/** "Not delivered": the order goes back to the leader with a reason, which is required. */
export function NotDeliveredDialog({ order, onClose }: { order: OrderView; onClose: () => void }) {
  const sendBack = useMutation({
    mutationFn: (reason: string) => api.post(`/my/orders/${order.id}/not-delivered`, { reason }),
    onSuccess: () => {
      toast.success("Sent back to your leader.");
      onClose();
    },
  });
  const form = useFormik({
    initialValues: { reason: "" },
    validationSchema: notDeliveredSchema,
    onSubmit: ({ reason }) => sendBack.mutate(reason.trim()),
  });

  return (
    <Modal open onOpenChange={onClose} title={`Not delivered to ${order.customer.name}`}>
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        <p className="text-sm text-muted-foreground">
          The order goes back to your leader with your reason.
        </p>
        <Field form={form} name="reason" label="Why?">
          <Textarea
            id="reason"
            rows={3}
            autoFocus
            placeholder="For example: nobody answered the door or the phone."
            {...form.getFieldProps("reason")}
          />
        </Field>
        <DialogButtons onClose={onClose} loading={sendBack.isPending} label="Send back" />
      </form>
    </Modal>
  );
}
```

- [ ] **Step 2: Write `frontend/src/pages/rider/trip.tsx`**

```tsx
import { useMutation, useQuery } from "@tanstack/react-query";
import { Check, MapPin, Navigation, Phone } from "lucide-react";
import { useState } from "react";
import { CityMap } from "@/components/app/city-map";
import { EmptyState, PageHeader, Panel, SubmitButton } from "@/components/app/common";
import { Loading } from "@/components/app/loading";
import { Button, buttonVariants } from "@/components/ui/button";
import { api } from "@/lib/api";
import { fmtEGP } from "@/lib/format";
import { routeRoads } from "@/lib/map-layout";
import { myTripQuery, useMapData } from "@/lib/queries";
import type { OrderView, Trip } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DeliverDialog, NotDeliveredDialog } from "./order-dialogs";

const mapsUrl = (order: OrderView) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${order.address}, ${order.placeName}, Hurghada, Egypt`,
  )}`;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function TripPage() {
  const query = useQuery(myTripQuery);
  return (
    <div className="mx-auto max-w-2xl">
      <Loading query={query}>
        {({ trip, waiting }) =>
          trip ? <OnTrip trip={trip} waiting={waiting} /> : <NoTrip waiting={waiting} />
        }
      </Loading>
    </div>
  );
}

function NoTrip({ waiting }: { waiting: OrderView[] }) {
  const start = useMutation({ mutationFn: () => api.post("/my/trip") });

  if (waiting.length === 0)
    return (
      <>
        <PageHeader title="My trip" />
        <Panel>
          <EmptyState
            title="No orders right now"
            description="When your leader hands you orders, they show up here."
          />
        </Panel>
      </>
    );

  return (
    <>
      <PageHeader
        title="My trip"
        description={`You have ${plural(waiting.length, "order")}. Start the trip when you leave the shop: Wassal puts the stops in the best order.`}
      />
      <SubmitButton
        size="lg"
        className="h-14 w-full text-base"
        loading={start.isPending}
        onClick={() => start.mutate()}
      >
        <Navigation aria-hidden /> Start trip
      </SubmitButton>
      <div className="mt-6">
        <OrderList orders={waiting} />
      </div>
    </>
  );
}

function OnTrip({ trip, waiting }: { trip: Trip; waiting: OrderView[] }) {
  const map = useMapData();
  const next = trip.stops.find((stop) => !stop.done);

  return (
    <div className="space-y-8">
      {next ? (
        <section aria-labelledby="next-stop">
          <p className="text-sm font-semibold text-primary">
            Next stop · {next.number === 0 ? "near the shop" : `stop ${next.number}`}
          </p>
          <h1 id="next-stop" className="text-3xl font-semibold sm:text-4xl">
            {next.placeName}
          </h1>
          <div className="mt-4 space-y-4">
            {next.orders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        </section>
      ) : (
        <PageHeader title="Every stop is done" description="Head back to the shop." />
      )}

      <section>
        <h2 className="mb-3 text-lg font-semibold">
          The whole trip · {plural(trip.stops.length, "stop")} · {trip.totalKm} km
        </h2>
        <Panel className="divide-y divide-border">
          {trip.stops.map((stop) => (
            <div
              key={stop.number}
              className={cn("flex items-center gap-3 p-4", stop === next && "bg-primary-tint")}
            >
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                  stop.done ? "bg-slate-200 text-slate-500" : "bg-primary text-primary-foreground",
                )}
              >
                {stop.done ? <Check className="size-4" aria-label="Done" /> : stop.number}
              </span>
              <div className="min-w-0">
                <p className={cn("font-medium", stop.done && "text-muted-foreground line-through")}>
                  {stop.placeName}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {stop.orders.map((order) => order.customer.name).join(", ")}
                </p>
              </div>
            </div>
          ))}
        </Panel>
      </section>

      {waiting.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold">Waiting for your next trip</h2>
          <p className="mb-3 text-sm text-muted-foreground">
            Handed to you while you were out. They join your next trip.
          </p>
          <OrderList orders={waiting} />
        </section>
      )}

      {map.data && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">Map</h2>
          <Panel className="p-3">
            <CityMap
              places={map.data.places}
              roads={map.data.roads}
              highlight={trip.legs.flatMap((leg) => routeRoads(leg.places))}
              stops={trip.stops}
            />
          </Panel>
        </section>
      )}
    </div>
  );
}

/** One order of the next stop, with everything the rider needs at the door. */
function OrderCard({ order }: { order: OrderView }) {
  const [dialog, setDialog] = useState<"deliver" | "not" | null>(null);
  const close = () => setDialog(null);

  return (
    <Panel className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xl font-semibold">{order.customer.name}</p>
          <p className="mt-1 text-base leading-6">{order.address}</p>
          <p className="text-sm text-muted-foreground">{order.placeName}</p>
        </div>
        <p className="shrink-0 text-right text-xl font-semibold tnum">
          {order.prepaid ? "Prepaid" : fmtEGP(order.total)}
        </p>
      </div>
      <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-sm">{order.description}</p>

      {order.status === "Delivered" ? (
        <p className="mt-4 flex items-center gap-2 text-sm font-medium text-success">
          <Check className="size-4" aria-hidden /> Delivered · collected{" "}
          {fmtEGP(order.collectedAmount ?? 0)}
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <a href={`tel:${order.customer.phone}`} className={buttonVariants({ variant: "outline" })}>
            <Phone aria-hidden /> Call
          </a>
          <a
            href={mapsUrl(order)}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: "outline" })}
          >
            <MapPin aria-hidden /> Google Maps
          </a>
          <Button size="lg" onClick={() => setDialog("deliver")}>
            Delivered
          </Button>
          <Button size="lg" variant="outline" onClick={() => setDialog("not")}>
            Not delivered
          </Button>
        </div>
      )}

      {dialog === "deliver" && <DeliverDialog order={order} onClose={close} />}
      {dialog === "not" && <NotDeliveredDialog order={order} onClose={close} />}
    </Panel>
  );
}

function OrderList({ orders }: { orders: OrderView[] }) {
  return (
    <Panel className="divide-y divide-border">
      {orders.map((order) => (
        <div key={order.id} className="flex items-start justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="font-medium">
              {order.customer.name} <span className="text-muted-foreground">· {order.placeName}</span>
            </p>
            <p className="truncate text-sm text-muted-foreground">{order.description}</p>
          </div>
          <p className="shrink-0 text-sm font-semibold tnum">
            {order.prepaid ? "Prepaid" : fmtEGP(order.total)}
          </p>
        </div>
      ))}
    </Panel>
  );
}
```

- [ ] **Step 3: Add the route**

In `frontend/src/App.tsx` add below `// Page imports`:

```tsx
import { TripPage } from "@/pages/rider/trip";
```

and replace `{/* Rider pages */}` with:

```tsx
              <Route path="/trip" element={<TripPage />} />
              {/* Rider pages */}
```

- [ ] **Step 4: Run the whole check**

```bash
cd /d/ds-project/frontend && npm run check
```

Expected: no ESLint errors, `tsc` silent, `Tests  23 passed (23)`.

- [ ] **Step 5: Look at it on a phone-sized window (needs the backend, a rider account and orders assigned to it)**

Chrome DevTools device toolbar at 375 × 812, log in as a rider.

Expected: with orders and no trip, the list and a full-width "Start trip"; after pressing it, the next stop in large type with its order cards (Call opens `tel:`, Google Maps opens a new tab searching "address, area, Hurghada, Egypt"), the numbered stop list and the map with the trip drawn and the stops numbered. "Delivered" opens a window with the total filled in; for a prepaid order it says "Prepaid: collect nothing." "Not delivered" refuses an empty reason.

- [ ] **Step 6: Commit**

Update `PROGRESS.md`, then:

```bash
cd /d/ds-project && git add frontend PROGRESS.md && git commit -m "Frontend: rider trip page with next stop, delivered and not-delivered dialogs"
```

---

### Task 8: Rider: History and Account

**Files:**
- Create: `frontend/src/pages/rider/history.tsx`, `frontend/src/pages/rider/account.tsx`
- Modify: `frontend/src/App.tsx` (routes `/history`, `/account`)

**Interfaces:** `HistoryPage()` reads `GET /my/history`; `AccountPage()` uses `useAuth()`.

- [ ] **Step 1: Write `frontend/src/pages/rider/history.tsx`**

```tsx
import { useQuery } from "@tanstack/react-query";
import { EmptyState, PageHeader, Panel } from "@/components/app/common";
import { Loading } from "@/components/app/loading";
import { get } from "@/lib/api";
import { fmtDay, fmtEGP, fmtTime } from "@/lib/format";
import type { HistoryDay } from "@/lib/types";

export function HistoryPage() {
  const query = useQuery({ queryKey: ["my-history"], queryFn: () => get<HistoryDay[]>("/my/history") });

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="History" description="Everything you delivered, newest day first." />
      <Loading query={query}>
        {(days) =>
          days.length === 0 ? (
            <Panel>
              <EmptyState title="Nothing delivered yet" />
            </Panel>
          ) : (
            <div className="space-y-8">
              {days.map((day) => (
                <section key={day.date}>
                  <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="font-semibold">{fmtDay(day.date)}</h2>
                    <p className="text-sm text-muted-foreground">
                      {day.orders.length} delivered · collected{" "}
                      <span className="font-semibold text-foreground tnum">
                        {fmtEGP(day.collected)}
                      </span>
                    </p>
                  </div>
                  <Panel className="divide-y divide-border">
                    {day.orders.map((order) => (
                      <div key={order.id} className="flex items-start justify-between gap-3 p-4 text-sm">
                        <div className="min-w-0">
                          <p className="font-medium">
                            {order.customer.name} · {order.placeName}
                          </p>
                          <p className="truncate text-muted-foreground">
                            {order.deliveredAt && `${fmtTime(order.deliveredAt)} · `}
                            {order.description}
                          </p>
                        </div>
                        <p className="shrink-0 font-semibold tnum">
                          {order.prepaid ? "Prepaid" : fmtEGP(order.collectedAmount ?? 0)}
                        </p>
                      </div>
                    ))}
                  </Panel>
                </section>
              ))}
            </div>
          )
        }
      </Loading>
    </div>
  );
}
```

- [ ] **Step 2: Write `frontend/src/pages/rider/account.tsx`**

```tsx
import { KeyRound, LogOut } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader, Panel } from "@/components/app/common";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";

export function AccountPage() {
  const { user, logout } = useAuth();
  if (!user) return null;

  const facts: [string, string][] = [
    ["Name", user.name],
    ["Email", user.email],
    ["Role", user.role],
  ];
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Account" />
      <Panel className="p-6">
        <dl className="space-y-4">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="text-lg font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link to="/change-password" className={buttonVariants({ variant: "outline" })}>
            <KeyRound aria-hidden /> Change password
          </Link>
          <Button variant="destructive" onClick={() => void logout()}>
            <LogOut aria-hidden /> Log out
          </Button>
        </div>
      </Panel>
    </div>
  );
}
```

- [ ] **Step 3: Add the routes**

In `frontend/src/App.tsx` add below `// Page imports`:

```tsx
import { AccountPage } from "@/pages/rider/account";
import { HistoryPage } from "@/pages/rider/history";
```

and replace `{/* Rider pages */}` with:

```tsx
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/account" element={<AccountPage />} />
              {/* Rider pages */}
```

- [ ] **Step 4: Run the whole check**

```bash
cd /d/ds-project/frontend && npm run check
```

Expected: no ESLint errors, `tsc` silent, `Tests  23 passed (23)`.

- [ ] **Step 5: Look at it (needs the backend and a rider with deliveries)**

Expected: `/history` groups deliveries under "Mon 07 Dec 2026"-style days with the day's collected total, prepaid orders saying "Prepaid"; `/account` shows name, email and role; "Log out" lands on `/login`, and reloading stays there (the cookie was cleared).

- [ ] **Step 6: Commit**

Update `PROGRESS.md`, then:

```bash
cd /d/ds-project && git add frontend PROGRESS.md && git commit -m "Frontend: rider history and account pages"
```

---

### Task 9: Leader: Today

**Files:**
- Create: `frontend/src/pages/leader/today.tsx`
- Modify: `frontend/src/App.tsx` (route `/today`)

**Interfaces:** `TodayPage()` reads `GET /reports/today` (`todayQuery`).

- [ ] **Step 1: Write `frontend/src/pages/leader/today.tsx`**

```tsx
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { EmptyState, PageHeader, Panel } from "@/components/app/common";
import { Loading } from "@/components/app/loading";
import { Table, Td, Th } from "@/components/app/table";
import { cairoYmd, fmtDay, fmtEGP } from "@/lib/format";
import { todayQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

function Stat({
  label,
  value,
  to,
  warn = false,
}: {
  label: string;
  value: number;
  to?: string | undefined;
  warn?: boolean;
}) {
  const body = (
    <>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={cn("mt-1 text-4xl font-semibold tnum", warn && "text-warning")}>{value}</p>
    </>
  );
  return to ? (
    <Link
      to={to}
      className="rounded-2xl border border-border bg-white p-5 shadow-sm transition hover:border-primary/40"
    >
      {body}
    </Link>
  ) : (
    <Panel className="p-5">{body}</Panel>
  );
}

export function TodayPage() {
  const query = useQuery(todayQuery);

  return (
    <>
      <PageHeader title="Today" description={fmtDay(cairoYmd())} />
      <Loading query={query}>
        {(today) => (
          <>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Stat label="Waiting" value={today.waiting} to="/assign" />
              <Stat label="Sent back" value={today.sentBack} to="/assign" warn={today.sentBack > 0} />
              <Stat label="With riders" value={today.withRiders} />
              <Stat label="Delivered today" value={today.deliveredToday} />
            </div>
            <h2 className="mb-3 mt-10 text-xl font-semibold">Riders</h2>
            <Panel>
              {today.riders.length === 0 ? (
                <EmptyState title="No active riders" description="Add riders on the Accounts page." />
              ) : (
                <Table
                  head={
                    <>
                      <Th>Rider</Th>
                      <Th right>Orders in hand</Th>
                      <Th right>Delivered today</Th>
                      <Th right>Collected today</Th>
                    </>
                  }
                >
                  {today.riders.map((rider) => (
                    <tr key={rider.id}>
                      <Td className="font-medium">{rider.name}</Td>
                      <Td right>{rider.inHand}</Td>
                      <Td right>{rider.delivered}</Td>
                      <Td right className="font-semibold">
                        {fmtEGP(rider.collected)}
                      </Td>
                    </tr>
                  ))}
                </Table>
              )}
            </Panel>
          </>
        )}
      </Loading>
    </>
  );
}
```

- [ ] **Step 2: Add the route**

In `frontend/src/App.tsx` add below `// Page imports`:

```tsx
import { TodayPage } from "@/pages/leader/today";
```

and replace `{/* Leader pages */}` with:

```tsx
              <Route path="/today" element={<TodayPage />} />
              {/* Leader pages */}
```

- [ ] **Step 3: Run the whole check**

```bash
cd /d/ds-project/frontend && npm run check
```

Expected: no ESLint errors, `tsc` silent, `Tests  23 passed (23)`.

- [ ] **Step 4: Look at it (needs the backend)**

Expected: after login the leader lands on `/today`: today's date, four numbers (with the 7 demo orders: Waiting 7), and one row per active rider. "Sent back" turns amber when above 0. The sidebar shows the seven leader links and the user box with "Password" and "Log out"; at 375 px the menu button opens the side menu.

- [ ] **Step 5: Commit**

Update `PROGRESS.md`, then:

```bash
cd /d/ds-project && git add frontend PROGRESS.md && git commit -m "Frontend: leader Today dashboard"
```

---

### Task 10: Leader: Orders and the order forms

**Files:**
- Create: `frontend/src/components/app/status-badge.tsx`, `frontend/src/pages/leader/order-form.tsx`, `frontend/src/pages/leader/orders.tsx`
- Modify: `frontend/src/App.tsx` (route `/orders`)

**Interfaces:**
- `StatusBadge({order})`: Waiting / Sent back / With rider / Delivered / Cancelled.
- `order-form.tsx`: `NewOrderDialog({places, onClose})`, `EditOrderDialog({order, places, onClose})`, `FixAmountDialog({order, onClose})`.
- API used: `GET /orders?date=&status=&riderId=`, `GET /customers/by-phone?phone=` (200 or 404), `GET /orders/quote?placeId=`, `POST /orders`, `PUT /orders/{id}`, `DELETE /orders/{id}`, `POST /orders/{id}/cancel`, `POST /orders/{id}/undeliver`, `PUT /orders/{id}/amount`.
- The fee is always sent as a number: the quote's value unless the leader changed it.

- [ ] **Step 1: Write `frontend/src/components/app/status-badge.tsx`**

```tsx
import type { OrderStatus, OrderView } from "@/lib/types";
import { cn } from "@/lib/utils";

const LOOK: Record<OrderStatus, [string, string]> = {
  New: ["Waiting", "bg-primary-tint text-primary"],
  WithRider: ["With rider", "bg-slate-100 text-slate-700"],
  Delivered: ["Delivered", "bg-success-tint text-success"],
  Cancelled: ["Cancelled", "bg-destructive-tint text-destructive"],
};

/** The order's status as a pill. A waiting order that a rider sent back says so. */
export function StatusBadge({ order }: { order: OrderView }) {
  const sentBack = order.status === "New" && order.notDeliveredReason !== null;
  const [label, look]: [string, string] = sentBack
    ? ["Sent back", "bg-warning-tint text-warning"]
    : LOOK[order.status];
  return (
    <span
      className={cn(
        "inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold",
        look,
      )}
    >
      {label}
    </span>
  );
}
```

- [ ] **Step 2: Write `frontend/src/pages/leader/order-form.tsx`**

```tsx
import { useMutation } from "@tanstack/react-query";
import { useFormik, type FormikProps } from "formik";
import { Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { InlineAlert, SubmitButton } from "@/components/app/common";
import { DialogButtons, Field, PlaceOptions, selectClass } from "@/components/app/field";
import { Modal } from "@/components/app/modal";
import { Input } from "@/components/ui/input";
import { ApiError, api, errorMessage, get } from "@/lib/api";
import { fmtEGP } from "@/lib/format";
import { amountSchema, cleanPhone, editOrderSchema, newOrderSchema } from "@/lib/schemas";
import type { CustomerView, OrderView, Place, Quote } from "@/lib/types";

type OrderFieldValues = {
  placeId: string;
  address: string;
  description: string;
  price: string;
  deliveryFee: string;
  prepaid: boolean;
};

type NewOrderValues = OrderFieldValues & { phone: string; customerId: number | null; name: string };

/** Puts the fee for an area in the form, from GET /orders/quote. It stays editable. */
function useFee(setFee: (fee: string) => void, startKm: number | null) {
  const [km, setKm] = useState<number | null>(startKm);
  const load = async (placeId: string) => {
    setKm(null);
    if (placeId === "") return;
    try {
      const quote = await get<Quote>("/orders/quote", { placeId });
      setKm(quote.distanceKm);
      setFee(String(quote.deliveryFee));
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };
  return { km, load };
}

/** Area, address, description, price, fee and prepaid: shared by the new and edit forms. */
function OrderFields<T extends OrderFieldValues>({
  form,
  places,
  km,
  onArea,
}: {
  form: FormikProps<T>;
  places: Place[];
  km: number | null;
  onArea: (placeId: string) => void;
}) {
  const total = (Number(form.values.price) || 0) + (Number(form.values.deliveryFee) || 0);
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field form={form} name="placeId" label="Area">
          <select
            id="placeId"
            className={selectClass}
            {...form.getFieldProps("placeId")}
            onChange={(e) => {
              form.handleChange(e);
              onArea(e.target.value);
            }}
          >
            <option value="">Choose an area</option>
            <PlaceOptions places={places} />
          </select>
        </Field>
        <Field form={form} name="address" label="Address">
          <Input id="address" placeholder="Street, building, floor" {...form.getFieldProps("address")} />
        </Field>
      </div>
      <Field form={form} name="description" label="What to deliver">
        <Input
          id="description"
          placeholder="For example: 2 large pizzas and a cola"
          {...form.getFieldProps("description")}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field form={form} name="price" label="Price (EGP)">
          <Input id="price" inputMode="numeric" {...form.getFieldProps("price")} />
        </Field>
        <Field
          form={form}
          name="deliveryFee"
          label={km === null ? "Delivery fee (EGP)" : `Delivery fee (EGP) · ${km} km from the shop`}
        >
          <Input id="deliveryFee" inputMode="numeric" {...form.getFieldProps("deliveryFee")} />
        </Field>
      </div>
      <label className="flex items-center gap-3 text-sm font-medium">
        <input
          type="checkbox"
          className="size-5 accent-primary"
          {...form.getFieldProps({ name: "prepaid", type: "checkbox" })}
        />
        Prepaid: the rider collects nothing
      </label>
      <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm">
        Total <span className="font-semibold tnum">{fmtEGP(total)}</span>
        {form.values.prepaid && " · already paid"}
      </p>
    </>
  );
}

/** New order: the mobile first. A known customer fills in; a new one is completed here. */
export function NewOrderDialog({ places, onClose }: { places: Place[]; onClose: () => void }) {
  const [lookup, setLookup] = useState<"idle" | "looking" | "found" | "new">("idle");
  const [orderCount, setOrderCount] = useState(0);
  const create = useMutation({
    mutationFn: (body: object) => api.post<OrderView>("/orders", body),
    onSuccess: () => {
      toast.success("Order added.");
      onClose();
    },
  });
  const form = useFormik<NewOrderValues>({
    initialValues: {
      phone: "",
      customerId: null,
      name: "",
      placeId: "",
      address: "",
      description: "",
      price: "",
      deliveryFee: "",
      prepaid: false,
    },
    validationSchema: newOrderSchema,
    onSubmit: (v) => {
      const placeId = Number(v.placeId);
      const address = v.address.trim();
      const order = {
        description: v.description.trim(),
        price: Number(v.price),
        deliveryFee: Number(v.deliveryFee),
        prepaid: v.prepaid,
      };
      create.mutate(
        v.customerId === null
          ? { newCustomer: { name: v.name.trim(), phone: cleanPhone(v.phone), placeId, address }, ...order }
          : { customerId: v.customerId, placeId, address, ...order },
      );
    },
  });
  const fee = useFee((value) => void form.setFieldValue("deliveryFee", value), null);

  const findCustomer = async () => {
    const phone = cleanPhone(form.values.phone);
    if (!/^\d{7,15}$/.test(phone)) {
      void form.setFieldTouched("phone", true);
      return;
    }
    setLookup("looking");
    try {
      const customer = await get<CustomerView>("/customers/by-phone", { phone });
      setOrderCount(customer.orderCount);
      await form.setValues({
        ...form.values,
        customerId: customer.id,
        name: customer.name,
        placeId: String(customer.placeId),
        address: customer.address,
      });
      setLookup("found");
      void fee.load(String(customer.placeId));
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        await form.setValues({
          ...form.values,
          customerId: null,
          name: "",
          placeId: "",
          address: "",
          deliveryFee: "",
        });
        setLookup("new");
        void fee.load("");
      } else {
        toast.error(errorMessage(error));
        setLookup("idle");
      }
    }
  };

  return (
    <Modal open onOpenChange={onClose} title="New order" className="max-w-2xl">
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        <Field form={form} name="phone" label="Customer's mobile">
          <div className="flex gap-2">
            <Input
              id="phone"
              type="tel"
              autoFocus
              placeholder="01001234567"
              {...form.getFieldProps("phone")}
              onChange={(e) => {
                form.handleChange(e);
                setLookup("idle");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void findCustomer();
                }
              }}
            />
            <SubmitButton
              type="button"
              variant="outline"
              loading={lookup === "looking"}
              onClick={() => void findCustomer()}
            >
              <Search aria-hidden /> Find
            </SubmitButton>
          </div>
        </Field>

        {lookup === "found" && (
          <InlineAlert
            title={`${form.values.name} · ${orderCount} earlier order${orderCount === 1 ? "" : "s"}`}
          >
            The area and address come from the customer's record. Change them here for this order only.
          </InlineAlert>
        )}
        {lookup === "new" && (
          <>
            <InlineAlert tone="warning" title="New customer">
              No customer has this mobile yet. Add a name: the customer is saved together with the order.
            </InlineAlert>
            <Field form={form} name="name" label="Customer's name">
              <Input id="name" {...form.getFieldProps("name")} />
            </Field>
          </>
        )}
        {(lookup === "found" || lookup === "new") && (
          <>
            <OrderFields form={form} places={places} km={fee.km} onArea={(id) => void fee.load(id)} />
            <DialogButtons onClose={onClose} loading={create.isPending} label="Add order" />
          </>
        )}
      </form>
    </Modal>
  );
}

export function EditOrderDialog({
  order,
  places,
  onClose,
}: {
  order: OrderView;
  places: Place[];
  onClose: () => void;
}) {
  const save = useMutation({
    mutationFn: (body: object) => api.put<OrderView>(`/orders/${order.id}`, body),
    onSuccess: () => {
      toast.success("Order saved.");
      onClose();
    },
  });
  const form = useFormik<OrderFieldValues>({
    initialValues: {
      placeId: String(order.placeId),
      address: order.address,
      description: order.description,
      price: String(order.price),
      deliveryFee: String(order.deliveryFee),
      prepaid: order.prepaid,
    },
    validationSchema: editOrderSchema,
    onSubmit: (v) =>
      save.mutate({
        placeId: Number(v.placeId),
        address: v.address.trim(),
        description: v.description.trim(),
        price: Number(v.price),
        deliveryFee: Number(v.deliveryFee),
        prepaid: v.prepaid,
      }),
  });
  const fee = useFee((value) => void form.setFieldValue("deliveryFee", value), order.distanceKm);
  const leavesTrip = order.rider !== null && form.values.placeId !== String(order.placeId);

  return (
    <Modal open onOpenChange={onClose} title={`Edit the order for ${order.customer.name}`} className="max-w-2xl">
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        <OrderFields form={form} places={places} km={fee.km} onArea={(id) => void fee.load(id)} />
        {leavesTrip && (
          <InlineAlert tone="warning" title="A new area takes the order out of the rider's current trip." />
        )}
        <DialogButtons onClose={onClose} loading={save.isPending} label="Save order" />
      </form>
    </Modal>
  );
}

/** The leader's fix when a rider typed the wrong amount. */
export function FixAmountDialog({ order, onClose }: { order: OrderView; onClose: () => void }) {
  const fix = useMutation({
    mutationFn: (collectedAmount: number) =>
      api.put<OrderView>(`/orders/${order.id}/amount`, { collectedAmount }),
    onSuccess: () => {
      toast.success("Amount fixed.");
      onClose();
    },
  });
  const form = useFormik({
    initialValues: { collectedAmount: String(order.collectedAmount ?? 0) },
    validationSchema: amountSchema,
    onSubmit: ({ collectedAmount }) => fix.mutate(Number(collectedAmount)),
  });

  return (
    <Modal open onOpenChange={onClose} title={`Fix the amount for ${order.customer.name}`}>
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        <p className="text-sm leading-6 text-muted-foreground">
          {order.rider?.name ?? "The rider"} recorded {fmtEGP(order.collectedAmount ?? 0)}. The
          order's total is {fmtEGP(order.total)}
          {order.prepaid ? " (prepaid)" : ""}.
        </p>
        <Field form={form} name="collectedAmount" label="Money collected (EGP)">
          <Input id="collectedAmount" inputMode="numeric" autoFocus {...form.getFieldProps("collectedAmount")} />
        </Field>
        <DialogButtons onClose={onClose} loading={fix.isPending} label="Save amount" />
      </form>
    </Modal>
  );
}
```

- [ ] **Step 3: Write `frontend/src/pages/leader/orders.tsx`**

```tsx
import { useMutation, useQuery } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog, EmptyState, PageHeader, Panel } from "@/components/app/common";
import { selectClass } from "@/components/app/field";
import { Loading } from "@/components/app/loading";
import { StatusBadge } from "@/components/app/status-badge";
import { Table, Td, Th } from "@/components/app/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, get } from "@/lib/api";
import { cairoYmd, fmtDay, fmtEGP, fmtTime } from "@/lib/format";
import { useMapData, useRiders } from "@/lib/queries";
import type { OrderStatus, OrderView } from "@/lib/types";
import { EditOrderDialog, FixAmountDialog, NewOrderDialog } from "./order-form";

type Action = "cancel" | "delete" | "undeliver";

type Dialog =
  | { kind: "new" }
  | { kind: "edit"; order: OrderView }
  | { kind: "amount"; order: OrderView }
  | { kind: "confirm"; action: Action; order: OrderView }
  | null;

const CONFIRM: Record<Action, { title: string; text: string; label: string; done: string }> = {
  cancel: {
    title: "Cancel this order?",
    text: "It stays on the list as cancelled and leaves the rider's trip.",
    label: "Cancel order",
    done: "Order cancelled.",
  },
  delete: {
    title: "Delete this order?",
    text: "It is removed for good. Cancel it instead to keep a record.",
    label: "Delete order",
    done: "Order deleted.",
  },
  undeliver: {
    title: "Undo “delivered”?",
    text: "For a mistake: the order goes back to the same rider, not delivered yet, and its collected amount is cleared.",
    label: "Undo delivered",
    done: "The order is with the rider again.",
  },
};

const STATUS_OPTIONS: [OrderStatus | "", string][] = [
  ["", "Every status"],
  ["New", "Waiting"],
  ["WithRider", "With rider"],
  ["Delivered", "Delivered"],
  ["Cancelled", "Cancelled"],
];

export function OrdersPage() {
  const today = cairoYmd();
  const [date, setDate] = useState(today);
  const [status, setStatus] = useState("");
  const [riderId, setRiderId] = useState("");
  const [dialog, setDialog] = useState<Dialog>(null);
  const riders = useRiders();
  const map = useMapData();
  const orders = useQuery({
    queryKey: ["orders", date, status, riderId],
    queryFn: () =>
      get<OrderView[]>("/orders", {
        date,
        status: status || undefined,
        riderId: riderId || undefined,
      }),
  });
  const act = useMutation({
    mutationFn: ({ action, order }: { action: Action; order: OrderView }) =>
      action === "delete"
        ? api.delete(`/orders/${order.id}`)
        : api.post(`/orders/${order.id}/${action}`),
    onSuccess: (_data, { action }) => toast.success(CONFIRM[action].done),
  });
  const close = () => setDialog(null);
  const places = map.data?.places ?? [];

  return (
    <>
      <PageHeader
        title="Orders"
        description={date === today ? "Today's orders, newest first." : `Orders taken on ${fmtDay(date)}.`}
        actions={
          <Button onClick={() => setDialog({ kind: "new" })} disabled={!map.data}>
            <Plus aria-hidden /> New order
          </Button>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="orders-day">Day</Label>
          <Input
            id="orders-day"
            type="date"
            value={date}
            max={today}
            onChange={(e) => setDate(e.target.value || today)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="orders-status">Status</Label>
          <select
            id="orders-status"
            className={selectClass}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {STATUS_OPTIONS.map(([value, label]) => (
              <option key={label} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="orders-rider">Rider</Label>
          <select
            id="orders-rider"
            className={selectClass}
            value={riderId}
            onChange={(e) => setRiderId(e.target.value)}
          >
            <option value="">Every rider</option>
            {riders.data?.map((rider) => (
              <option key={rider.id} value={rider.id}>
                {rider.name}
                {rider.active ? "" : " (disabled)"}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Panel>
        <Loading query={orders}>
          {(list) =>
            list.length === 0 ? (
              <EmptyState title="No orders" description="Nothing matches this day and these filters." />
            ) : (
              <Table
                head={
                  <>
                    <Th>Time</Th>
                    <Th>Customer</Th>
                    <Th>Area and address</Th>
                    <Th>Order</Th>
                    <Th right>Total</Th>
                    <Th>Rider</Th>
                    <Th>Status</Th>
                    <Th>
                      <span className="sr-only">Actions</span>
                    </Th>
                  </>
                }
              >
                {list.map((order) => (
                  <tr key={order.id}>
                    <Td className="tnum">{fmtTime(order.createdAt)}</Td>
                    <Td>
                      <p className="font-medium">{order.customer.name}</p>
                      <p className="text-xs text-muted-foreground tnum">{order.customer.phone}</p>
                    </Td>
                    <Td>
                      <p>{order.placeName}</p>
                      <p className="max-w-[14rem] text-xs text-muted-foreground">{order.address}</p>
                    </Td>
                    <Td className="max-w-[16rem]">{order.description}</Td>
                    <Td right>
                      <p className="font-semibold">{fmtEGP(order.total)}</p>
                      <p className="text-xs text-muted-foreground">
                        {order.prepaid ? "Prepaid" : `fee ${fmtEGP(order.deliveryFee)}`}
                      </p>
                    </Td>
                    <Td>{order.rider?.name ?? "—"}</Td>
                    <Td>
                      <StatusBadge order={order} />
                      {order.status === "New" && order.notDeliveredReason && (
                        <p className="mt-1 max-w-[14rem] text-xs text-warning">
                          “{order.notDeliveredReason}”
                        </p>
                      )}
                      {order.status === "Delivered" && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          collected {fmtEGP(order.collectedAmount ?? 0)}
                        </p>
                      )}
                    </Td>
                    <Td>
                      <RowActions order={order} open={setDialog} />
                    </Td>
                  </tr>
                ))}
              </Table>
            )
          }
        </Loading>
      </Panel>

      {dialog?.kind === "new" && <NewOrderDialog places={places} onClose={close} />}
      {dialog?.kind === "edit" && <EditOrderDialog order={dialog.order} places={places} onClose={close} />}
      {dialog?.kind === "amount" && <FixAmountDialog order={dialog.order} onClose={close} />}
      {dialog?.kind === "confirm" && (
        <ConfirmDialog
          open
          onOpenChange={close}
          title={CONFIRM[dialog.action].title}
          description={CONFIRM[dialog.action].text}
          confirmLabel={CONFIRM[dialog.action].label}
          destructive={dialog.action !== "undeliver"}
          onConfirm={() =>
            // A refusal is already shown as a toast by the mutation cache; the window just closes.
            act.mutateAsync({ action: dialog.action, order: dialog.order }).then(
              () => undefined,
              () => undefined,
            )
          }
        />
      )}
    </>
  );
}

function RowActions({ order, open }: { order: OrderView; open: (dialog: Dialog) => void }) {
  const live = order.status === "New" || order.status === "WithRider";
  const confirm = (action: Action) => open({ kind: "confirm", action, order });

  return (
    <div className="flex justify-end gap-1">
      {live && (
        <>
          <Button size="sm" variant="outline" onClick={() => open({ kind: "edit", order })}>
            <Pencil aria-hidden /> Edit
          </Button>
          <Button size="sm" variant="outline" onClick={() => confirm("cancel")}>
            Cancel
          </Button>
        </>
      )}
      {order.status === "Delivered" && (
        <>
          <Button size="sm" variant="outline" onClick={() => open({ kind: "amount", order })}>
            Fix amount
          </Button>
          <Button size="sm" variant="outline" onClick={() => confirm("undeliver")}>
            Undo delivered
          </Button>
        </>
      )}
      {order.status !== "Delivered" && (
        <Button
          size="icon"
          variant="ghost"
          aria-label={`Delete the order for ${order.customer.name}`}
          onClick={() => confirm("delete")}
        >
          <Trash2 aria-hidden />
        </Button>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Add the route**

In `frontend/src/App.tsx` add below `// Page imports`:

```tsx
import { OrdersPage } from "@/pages/leader/orders";
```

and replace `{/* Leader pages */}` with:

```tsx
              <Route path="/orders" element={<OrdersPage />} />
              {/* Leader pages */}
```

- [ ] **Step 5: Run the whole check**

```bash
cd /d/ds-project/frontend && npm run check
```

Expected: no ESLint errors, `tsc` silent, `Tests  23 passed (23)`. If `tsc` refuses `form={form}` on `OrderFields` (Formik's `useFormik` result against `FormikProps<T>`), change that prop's type to `ReturnType<typeof useFormik<T>>`; nothing else.

- [ ] **Step 6: Look at it (needs the backend)**

Expected on `/orders`: today's 7 demo orders; the day picker, status and rider filters change the list. "New order" → type `01000000000` (a demo customer) → Find → the name, area and address fill in and the fee and km appear; changing the area changes the fee; "Prepaid" shows "already paid". Typing an unknown mobile → "New customer" with a name field; saving adds the order and the customer (visible later on Customers). Edit, Cancel and Delete work on a waiting order; on a delivered order only "Fix amount" and "Undo delivered" show; a sent-back order shows its reason in amber.

- [ ] **Step 7: Commit**

Update `PROGRESS.md`, then:

```bash
cd /d/ds-project && git add frontend PROGRESS.md && git commit -m "Frontend: leader orders page with phone-first new-order form, edit and fixes"
```

---

### Task 11: Leader: Assign

**Files:**
- Create: `frontend/src/pages/leader/assign.tsx`
- Modify: `frontend/src/App.tsx` (route `/assign`)

**Interfaces:** `AssignPage()`. Reads `GET /orders/open` (already sorted by area, then age) and the active riders; sends `POST /orders/assign {orderIds, riderId}` (all or nothing on the server).

- [ ] **Step 1: Write `frontend/src/pages/leader/assign.tsx`**

```tsx
import { useMutation, useQuery } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { Fragment, useState } from "react";
import { toast } from "sonner";
import { EmptyState, PageHeader, Panel, SubmitButton } from "@/components/app/common";
import { selectClass } from "@/components/app/field";
import { Loading } from "@/components/app/loading";
import { StatusBadge } from "@/components/app/status-badge";
import { Table, Td, Th } from "@/components/app/table";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { api, get } from "@/lib/api";
import { cairoYmd, fmtDay, fmtEGP, fmtTime } from "@/lib/format";
import { useRiders } from "@/lib/queries";
import { assignSchema, firstError } from "@/lib/schemas";
import type { OrderView } from "@/lib/types";

/** The server sorts by area; this keeps that order and groups the orders under each area. */
function byArea(orders: OrderView[]) {
  const groups = new Map<string, OrderView[]>();
  for (const order of orders) groups.set(order.placeName, [...(groups.get(order.placeName) ?? []), order]);
  return [...groups];
}

const plural = (n: number) => `${n} order${n === 1 ? "" : "s"}`;
const checkbox = "size-5 accent-primary";

export function AssignPage() {
  const open = useQuery({ queryKey: ["orders", "open"], queryFn: () => get<OrderView[]>("/orders/open") });
  const riders = useRiders();
  const [picked, setPicked] = useState<number[]>([]);
  const [riderId, setRiderId] = useState("");
  const active = riders.data?.filter((rider) => rider.active) ?? [];
  const riderName = active.find((rider) => rider.id === riderId)?.name ?? "";
  const problem = firstError(assignSchema, { orderIds: picked, riderId });

  const assign = useMutation({
    mutationFn: (body: { orderIds: number[]; riderId: string }) => api.post("/orders/assign", body),
    onSuccess: (_data, body) => {
      toast.success(`${plural(body.orderIds.length)} handed to ${riderName}.`);
      setPicked([]);
    },
  });

  const pick = (ids: number[], on: boolean) =>
    setPicked((now) => (on ? [...new Set([...now, ...ids])] : now.filter((id) => !ids.includes(id))));

  return (
    <>
      <PageHeader
        title="Assign"
        description="Every order that is waiting or out with a rider, by area. Tick orders, pick a rider, assign. Orders already with a rider move to the one you pick."
      />

      <Panel className="mb-4 flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-[14rem] flex-1 space-y-1.5">
          <Label htmlFor="assign-rider">Rider</Label>
          <select
            id="assign-rider"
            className={selectClass}
            value={riderId}
            onChange={(e) => setRiderId(e.target.value)}
          >
            <option value="">Choose a rider</option>
            {active.map((rider) => (
              <option key={rider.id} value={rider.id}>
                {rider.name}
              </option>
            ))}
          </select>
        </div>
        <SubmitButton
          loading={assign.isPending}
          disabled={problem !== null}
          onClick={() => assign.mutate({ orderIds: picked, riderId })}
        >
          <Send aria-hidden /> Assign
        </SubmitButton>
        {picked.length > 0 && (
          <Button variant="ghost" onClick={() => setPicked([])}>
            Clear
          </Button>
        )}
        <p className="w-full text-sm text-muted-foreground">
          {problem ?? `${plural(picked.length)} for ${riderName}.`}
        </p>
      </Panel>

      <Panel>
        <Loading query={open}>
          {(orders) =>
            orders.length === 0 ? (
              <EmptyState
                title="Nothing to assign"
                description="New orders show up here until they are delivered or cancelled."
              />
            ) : (
              <Table
                head={
                  <>
                    <Th>
                      <span className="sr-only">Pick</span>
                    </Th>
                    <Th>Customer</Th>
                    <Th>Order</Th>
                    <Th right>Total</Th>
                    <Th>Now</Th>
                    <Th>Taken</Th>
                  </>
                }
              >
                {byArea(orders).map(([area, rows]) => {
                  const ids = rows.map((order) => order.id);
                  return (
                    <Fragment key={area}>
                      <tr className="bg-slate-50">
                        <Td>
                          <input
                            type="checkbox"
                            className={checkbox}
                            aria-label={`Pick every order in ${area}`}
                            checked={ids.every((id) => picked.includes(id))}
                            onChange={(e) => pick(ids, e.target.checked)}
                          />
                        </Td>
                        <Td colSpan={5} className="font-semibold">
                          {area} · {plural(rows.length)}
                        </Td>
                      </tr>
                      {rows.map((order) => (
                        <tr key={order.id}>
                          <Td>
                            <input
                              type="checkbox"
                              className={checkbox}
                              aria-label={`Pick the order for ${order.customer.name}`}
                              checked={picked.includes(order.id)}
                              onChange={(e) => pick([order.id], e.target.checked)}
                            />
                          </Td>
                          <Td>
                            <p className="font-medium">{order.customer.name}</p>
                            <p className="max-w-[16rem] text-xs text-muted-foreground">{order.address}</p>
                          </Td>
                          <Td className="max-w-[16rem]">{order.description}</Td>
                          <Td right>{order.prepaid ? "Prepaid" : fmtEGP(order.total)}</Td>
                          <Td>
                            {order.rider ? `With ${order.rider.name}` : <StatusBadge order={order} />}
                            {order.status === "New" && order.notDeliveredReason && (
                              <p className="mt-1 max-w-[14rem] text-xs text-warning">
                                “{order.notDeliveredReason}”
                              </p>
                            )}
                          </Td>
                          <Td className="whitespace-nowrap text-xs text-muted-foreground">
                            {fmtDay(cairoYmd(new Date(order.createdAt)))} {fmtTime(order.createdAt)}
                          </Td>
                        </tr>
                      ))}
                    </Fragment>
                  );
                })}
              </Table>
            )
          }
        </Loading>
      </Panel>
    </>
  );
}
```

- [ ] **Step 2: Add the route**

In `frontend/src/App.tsx` add below `// Page imports`:

```tsx
import { AssignPage } from "@/pages/leader/assign";
```

and replace `{/* Leader pages */}` with:

```tsx
              <Route path="/assign" element={<AssignPage />} />
              {/* Leader pages */}
```

- [ ] **Step 3: Run the whole check**

```bash
cd /d/ds-project/frontend && npm run check
```

Expected: no ESLint errors, `tsc` silent, `Tests  23 passed (23)`.

- [ ] **Step 4: Look at it (needs the backend and two riders)**

Expected: orders grouped under area rows; ticking an area row ticks its orders. With nothing ticked the line says "Tick at least one order." and Assign is disabled; with orders and no rider, "Choose a rider." Assigning shows "3 orders handed to …", the rows now say "With …", and picking them again for the other rider moves them.

- [ ] **Step 5: Commit**

Update `PROGRESS.md`, then:

```bash
cd /d/ds-project && git add frontend PROGRESS.md && git commit -m "Frontend: leader bulk assign page, grouped by area"
```

---

### Task 12: Leader: Customers

**Files:**
- Create: `frontend/src/pages/leader/customers.tsx`
- Modify: `frontend/src/App.tsx` (route `/customers`)

**Interfaces:** `CustomersPage()`. `GET /customers?search=` (name contains or phone starts with, at most 100), `POST /customers`, `PUT /customers/{id}`, `DELETE /customers/{id}` (409 when the customer has orders).

- [ ] **Step 1: Write `frontend/src/pages/leader/customers.tsx`**

```tsx
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { useFormik } from "formik";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog, EmptyState, PageHeader, Panel } from "@/components/app/common";
import { DialogButtons, Field, PlaceOptions, selectClass } from "@/components/app/field";
import { Loading } from "@/components/app/loading";
import { Modal } from "@/components/app/modal";
import { Table, Td, Th } from "@/components/app/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, get } from "@/lib/api";
import { useMapData } from "@/lib/queries";
import { cleanPhone, customerSchema } from "@/lib/schemas";
import type { CustomerView, Place } from "@/lib/types";

export function CustomersPage() {
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<CustomerView | "new" | null>(null);
  const [deleting, setDeleting] = useState<CustomerView | null>(null);
  const map = useMapData();
  const term = search.trim();
  const customers = useQuery({
    queryKey: ["customers", term],
    queryFn: () => get<CustomerView[]>("/customers", { search: term || undefined }),
    placeholderData: keepPreviousData,
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.delete(`/customers/${id}`),
    onSuccess: () => toast.success("Customer deleted."),
  });

  return (
    <>
      <PageHeader
        title="Customers"
        description="Search by name or mobile. A customer with orders cannot be deleted."
        actions={
          <Button onClick={() => setEditing("new")} disabled={!map.data}>
            <Plus aria-hidden /> Add customer
          </Button>
        }
      />
      <div className="relative mb-4 max-w-md">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          aria-label="Search customers"
          placeholder="Name or mobile"
          className="pl-10"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <Panel>
        <Loading query={customers}>
          {(list) =>
            list.length === 0 ? (
              <EmptyState title={term ? "No customer matches" : "No customers yet"} />
            ) : (
              <>
                <Table
                  head={
                    <>
                      <Th>Name</Th>
                      <Th>Mobile</Th>
                      <Th>Area</Th>
                      <Th>Address</Th>
                      <Th right>Orders</Th>
                      <Th>
                        <span className="sr-only">Actions</span>
                      </Th>
                    </>
                  }
                >
                  {list.map((customer) => (
                    <tr key={customer.id}>
                      <Td className="font-medium">{customer.name}</Td>
                      <Td className="tnum">{customer.phone}</Td>
                      <Td>{customer.placeName}</Td>
                      <Td className="max-w-[18rem]">{customer.address}</Td>
                      <Td right>{customer.orderCount}</Td>
                      <Td>
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="outline" onClick={() => setEditing(customer)}>
                            <Pencil aria-hidden /> Edit
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Delete ${customer.name}`}
                            title={
                              customer.orderCount > 0
                                ? "Customers with orders cannot be deleted."
                                : "Delete"
                            }
                            disabled={customer.orderCount > 0}
                            onClick={() => setDeleting(customer)}
                          >
                            <Trash2 aria-hidden />
                          </Button>
                        </div>
                      </Td>
                    </tr>
                  ))}
                </Table>
                {list.length === 100 && (
                  <p className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
                    Showing the first 100. Type more of the name or mobile to narrow it down.
                  </p>
                )}
              </>
            )
          }
        </Loading>
      </Panel>

      {editing && map.data && (
        <CustomerDialog
          customer={editing === "new" ? null : editing}
          places={map.data.places}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          open
          onOpenChange={() => setDeleting(null)}
          title={`Delete ${deleting.name}?`}
          description="The customer is removed for good."
          confirmLabel="Delete customer"
          onConfirm={() =>
            remove.mutateAsync(deleting.id).then(
              () => undefined,
              () => undefined,
            )
          }
        />
      )}
    </>
  );
}

function CustomerDialog({
  customer,
  places,
  onClose,
}: {
  customer: CustomerView | null;
  places: Place[];
  onClose: () => void;
}) {
  const save = useMutation({
    mutationFn: (body: { name: string; phone: string; placeId: number; address: string }) =>
      customer ? api.put(`/customers/${customer.id}`, body) : api.post("/customers", body),
    onSuccess: () => {
      toast.success(customer ? "Customer saved." : "Customer added.");
      onClose();
    },
  });
  const form = useFormik({
    initialValues: {
      name: customer?.name ?? "",
      phone: customer?.phone ?? "",
      placeId: customer ? String(customer.placeId) : "",
      address: customer?.address ?? "",
    },
    validationSchema: customerSchema,
    onSubmit: (v) =>
      save.mutate({
        name: v.name.trim(),
        phone: cleanPhone(v.phone),
        placeId: Number(v.placeId),
        address: v.address.trim(),
      }),
  });

  return (
    <Modal open onOpenChange={onClose} title={customer ? `Edit ${customer.name}` : "Add a customer"}>
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        <Field form={form} name="name" label="Name">
          <Input id="name" autoFocus {...form.getFieldProps("name")} />
        </Field>
        <Field form={form} name="phone" label="Mobile">
          <Input id="phone" type="tel" placeholder="01001234567" {...form.getFieldProps("phone")} />
        </Field>
        <Field form={form} name="placeId" label="Area">
          <select id="placeId" className={selectClass} {...form.getFieldProps("placeId")}>
            <option value="">Choose an area</option>
            <PlaceOptions places={places} />
          </select>
        </Field>
        <Field form={form} name="address" label="Address">
          <Input id="address" placeholder="Street, building, floor" {...form.getFieldProps("address")} />
        </Field>
        <DialogButtons
          onClose={onClose}
          loading={save.isPending}
          label={customer ? "Save customer" : "Add customer"}
        />
      </form>
    </Modal>
  );
}
```

- [ ] **Step 2: Add the route**

In `frontend/src/App.tsx` add below `// Page imports`:

```tsx
import { CustomersPage } from "@/pages/leader/customers";
```

and replace `{/* Leader pages */}` with:

```tsx
              <Route path="/customers" element={<CustomersPage />} />
              {/* Leader pages */}
```

- [ ] **Step 3: Run the whole check**

```bash
cd /d/ds-project/frontend && npm run check
```

Expected: no ESLint errors, `tsc` silent, `Tests  23 passed (23)`.

- [ ] **Step 4: Look at it (needs the backend)**

Expected: the 7 demo customers A to Z; typing `0100000000` or part of a name narrows the list as you type. Adding a customer with an existing mobile shows the server's 409 message in a toast and keeps the window open. Delete is greyed out for customers with orders; a new customer without orders can be deleted.

- [ ] **Step 5: Commit**

Update `PROGRESS.md`, then:

```bash
cd /d/ds-project && git add frontend PROGRESS.md && git commit -m "Frontend: leader customers page (search, add, edit, delete)"
```

---

### Task 13: Leader: Reports

**Files:**
- Create: `frontend/src/pages/leader/reports.tsx`
- Modify: `frontend/src/App.tsx` (route `/reports`)

**Interfaces:** `ReportsPage()`. `GET /reports/riders?date=` and `GET /reports/daily-sales?from=&to=` (default the last 30 days, at most 366).

- [ ] **Step 1: Write `frontend/src/pages/leader/reports.tsx`**

```tsx
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { EmptyState, InlineAlert, PageHeader, Panel } from "@/components/app/common";
import { Loading } from "@/components/app/loading";
import { Table, Td, Th } from "@/components/app/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { get } from "@/lib/api";
import { addDaysYmd, cairoYmd, fmtDay, fmtEGP } from "@/lib/format";
import { firstError, salesRangeSchema } from "@/lib/schemas";
import type { RiderMoney, SalesDay } from "@/lib/types";

export function ReportsPage() {
  const today = cairoYmd();
  const [day, setDay] = useState(today);
  const [from, setFrom] = useState(addDaysYmd(today, -29));
  const [to, setTo] = useState(today);
  const problem = firstError(salesRangeSchema, { from, to });

  const money = useQuery({
    queryKey: ["reports", "riders", day],
    queryFn: () => get<RiderMoney[]>("/reports/riders", { date: day }),
  });
  const sales = useQuery({
    queryKey: ["reports", "sales", from, to],
    queryFn: () => get<SalesDay[]>("/reports/daily-sales", { from, to }),
    enabled: problem === null,
  });

  return (
    <>
      <PageHeader title="Reports" description="Every day here is a day in Cairo time." />

      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Rider money</h2>
            <p className="text-sm text-muted-foreground">What each rider delivered and collected.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="money-day">Day</Label>
            <Input
              id="money-day"
              type="date"
              value={day}
              max={today}
              onChange={(e) => setDay(e.target.value || today)}
            />
          </div>
        </div>
        <Panel>
          <Loading query={money}>{(rows) => <RiderMoneyTable rows={rows} />}</Loading>
        </Panel>
      </section>

      <section className="mt-12">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Daily sales</h2>
            <p className="text-sm text-muted-foreground">
              Price plus fee of the orders delivered each day, prepaid ones included.
            </p>
          </div>
          <div className="flex gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="sales-from">From</Label>
              <Input
                id="sales-from"
                type="date"
                value={from}
                max={today}
                onChange={(e) => setFrom(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sales-to">To</Label>
              <Input
                id="sales-to"
                type="date"
                value={to}
                max={today}
                onChange={(e) => setTo(e.target.value)}
              />
            </div>
          </div>
        </div>
        {problem ? (
          <InlineAlert tone="warning" title={problem} />
        ) : (
          <Panel>
            <Loading query={sales}>{(rows) => <SalesTable rows={rows} />}</Loading>
          </Panel>
        )}
      </section>
    </>
  );
}

function RiderMoneyTable({ rows }: { rows: RiderMoney[] }) {
  if (rows.length === 0) return <EmptyState title="No deliveries that day" />;
  const delivered = rows.reduce((sum, row) => sum + row.delivered, 0);
  const collected = rows.reduce((sum, row) => sum + row.collected, 0);
  return (
    <Table
      head={
        <>
          <Th>Rider</Th>
          <Th right>Delivered</Th>
          <Th right>Collected</Th>
        </>
      }
    >
      {rows.map((row) => (
        <tr key={row.id}>
          <Td className="font-medium">{row.name}</Td>
          <Td right>{row.delivered}</Td>
          <Td right>{fmtEGP(row.collected)}</Td>
        </tr>
      ))}
      <tr className="bg-slate-50/60 font-semibold">
        <Td>Total</Td>
        <Td right>{delivered}</Td>
        <Td right>{fmtEGP(collected)}</Td>
      </tr>
    </Table>
  );
}

function SalesTable({ rows }: { rows: SalesDay[] }) {
  const top = Math.max(1, ...rows.map((row) => row.sales));
  const orders = rows.reduce((sum, row) => sum + row.orders, 0);
  const sales = rows.reduce((sum, row) => sum + row.sales, 0);
  return (
    <Table
      head={
        <>
          <Th>Day</Th>
          <Th right>Orders</Th>
          <Th right>Sales</Th>
          <Th className="w-1/3">
            <span className="sr-only">Bar</span>
          </Th>
        </>
      }
    >
      {rows.map((row) => (
        <tr key={row.date}>
          <Td className="whitespace-nowrap">{fmtDay(row.date)}</Td>
          <Td right>{row.orders}</Td>
          <Td right>{fmtEGP(row.sales)}</Td>
          <Td>
            <div
              className="h-2 rounded-full bg-primary/80"
              style={{ width: `${(row.sales / top) * 100}%` }}
            />
          </Td>
        </tr>
      ))}
      <tr className="bg-slate-50/60 font-semibold">
        <Td>Total</Td>
        <Td right>{orders}</Td>
        <Td right>{fmtEGP(sales)}</Td>
        <Td />
      </tr>
    </Table>
  );
}
```

- [ ] **Step 2: Add the route**

In `frontend/src/App.tsx` add below `// Page imports`:

```tsx
import { ReportsPage } from "@/pages/leader/reports";
```

and replace `{/* Leader pages */}` with:

```tsx
              <Route path="/reports" element={<ReportsPage />} />
              {/* Leader pages */}
```

- [ ] **Step 3: Run the whole check**

```bash
cd /d/ds-project/frontend && npm run check
```

Expected: no ESLint errors, `tsc` silent, `Tests  23 passed (23)`.

- [ ] **Step 4: Look at it (needs the backend and a few deliveries)**

Expected: rider money for today with a total row; another day changes it. Daily sales shows 30 rows (empty days at 0) ending today with a bar per day; putting "To" before "From" shows "The last day must be on or after the first." instead of the table, and a range over 366 days shows "Pick at most 366 days."

- [ ] **Step 5: Commit**

Update `PROGRESS.md`, then:

```bash
cd /d/ds-project && git add frontend PROGRESS.md && git commit -m "Frontend: leader reports (rider money by day, daily sales by range)"
```

---

### Task 14: Leader: Accounts

**Files:**
- Create: `frontend/src/pages/leader/accounts.tsx`
- Modify: `frontend/src/App.tsx` (route `/accounts`)

**Interfaces:** `AccountsPage()`. `GET /users`, `POST /users {name, email, role, password}` (409 when the email exists), `POST /users/{id}/disable`, `POST /users/{id}/enable`, `POST /users/{id}/reset-password {password}`. The leader's own row has no actions (the server refuses disabling it; the leader's own password goes through "Password" in the menu).

- [ ] **Step 1: Write `frontend/src/pages/leader/accounts.tsx`**

```tsx
import { useMutation, useQuery } from "@tanstack/react-query";
import { useFormik } from "formik";
import { KeyRound, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog, PageHeader, Panel } from "@/components/app/common";
import { DialogButtons, Field, selectClass } from "@/components/app/field";
import { Loading } from "@/components/app/loading";
import { Modal } from "@/components/app/modal";
import { Table, Td, Th } from "@/components/app/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { usersQuery } from "@/lib/queries";
import { resetPasswordSchema, userSchema } from "@/lib/schemas";
import type { UserView } from "@/lib/types";
import { cn } from "@/lib/utils";

const PASSWORD_HINT =
  "At least 8 characters, with an upper-case letter, a lower-case letter and a digit. The account's owner chooses a new one at the first login.";

export function AccountsPage() {
  const { user } = useAuth();
  const users = useQuery(usersQuery);
  const [adding, setAdding] = useState(false);
  const [resetting, setResetting] = useState<UserView | null>(null);
  const [disabling, setDisabling] = useState<UserView | null>(null);
  const setActive = useMutation({
    mutationFn: ({ account, active }: { account: UserView; active: boolean }) =>
      api.post(`/users/${account.id}/${active ? "enable" : "disable"}`),
    onSuccess: (_data, { account, active }) =>
      toast.success(
        active ? `${account.name} can log in again.` : `${account.name} can no longer log in.`,
      ),
  });

  return (
    <>
      <PageHeader
        title="Accounts"
        description="The leaders and the riders. Nobody signs up: every account is made here."
        actions={
          <Button onClick={() => setAdding(true)}>
            <Plus aria-hidden /> Add account
          </Button>
        }
      />
      <Panel>
        <Loading query={users}>
          {(list) => (
            <Table
              head={
                <>
                  <Th>Name</Th>
                  <Th>Email</Th>
                  <Th>Role</Th>
                  <Th>Status</Th>
                  <Th>
                    <span className="sr-only">Actions</span>
                  </Th>
                </>
              }
            >
              {list.map((account) => (
                <tr key={account.id}>
                  <Td className="font-medium">
                    {account.name}
                    {account.id === user?.id && (
                      <span className="ml-2 text-xs font-normal text-muted-foreground">(you)</span>
                    )}
                  </Td>
                  <Td>{account.email}</Td>
                  <Td>{account.role}</Td>
                  <Td>
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold",
                        account.active ? "bg-success-tint text-success" : "bg-slate-100 text-slate-600",
                      )}
                    >
                      {account.active ? "Active" : "Disabled"}
                    </span>
                  </Td>
                  <Td>
                    {account.id !== user?.id && (
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="outline" onClick={() => setResetting(account)}>
                          <KeyRound aria-hidden /> New password
                        </Button>
                        {account.active ? (
                          <Button size="sm" variant="outline" onClick={() => setDisabling(account)}>
                            Disable
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setActive.mutate({ account, active: true })}
                          >
                            Enable
                          </Button>
                        )}
                      </div>
                    )}
                  </Td>
                </tr>
              ))}
            </Table>
          )}
        </Loading>
      </Panel>

      {adding && <AddAccountDialog onClose={() => setAdding(false)} />}
      {resetting && <NewPasswordDialog account={resetting} onClose={() => setResetting(null)} />}
      {disabling && (
        <ConfirmDialog
          open
          onOpenChange={() => setDisabling(null)}
          title={`Disable ${disabling.name}?`}
          description="The account is logged out within 15 minutes and cannot log in until you enable it again. Its orders stay with it: move them on the Assign page."
          confirmLabel="Disable account"
          onConfirm={() =>
            setActive.mutateAsync({ account: disabling, active: false }).then(
              () => undefined,
              () => undefined,
            )
          }
        />
      )}
    </>
  );
}

function AddAccountDialog({ onClose }: { onClose: () => void }) {
  const add = useMutation({
    mutationFn: (body: { name: string; email: string; role: string; password: string }) =>
      api.post<UserView>("/users", body),
    onSuccess: (_data, body) => {
      toast.success(`${body.name} added. Hand over the email and the first password.`);
      onClose();
    },
  });
  const form = useFormik({
    initialValues: { name: "", email: "", role: "Rider", password: "" },
    validationSchema: userSchema,
    onSubmit: (v) =>
      add.mutate({ name: v.name.trim(), email: v.email.trim(), role: v.role, password: v.password }),
  });

  return (
    <Modal open onOpenChange={onClose} title="Add an account">
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        <Field form={form} name="name" label="Full name">
          <Input id="name" autoFocus {...form.getFieldProps("name")} />
        </Field>
        <Field form={form} name="email" label="Email (the login name; Wassal never sends mail)">
          <Input id="email" type="email" autoComplete="off" {...form.getFieldProps("email")} />
        </Field>
        <Field form={form} name="role" label="Role">
          <select id="role" className={selectClass} {...form.getFieldProps("role")}>
            <option value="Rider">Rider</option>
            <option value="Leader">Leader</option>
          </select>
        </Field>
        <Field form={form} name="password" label="First password">
          <PasswordInput id="password" autoComplete="new-password" {...form.getFieldProps("password")} />
        </Field>
        <p className="-mt-2 text-xs text-muted-foreground">{PASSWORD_HINT}</p>
        <DialogButtons onClose={onClose} loading={add.isPending} label="Add account" />
      </form>
    </Modal>
  );
}

function NewPasswordDialog({ account, onClose }: { account: UserView; onClose: () => void }) {
  const reset = useMutation({
    mutationFn: (password: string) => api.post(`/users/${account.id}/reset-password`, { password }),
    onSuccess: () => {
      toast.success(`New password set for ${account.name}.`);
      onClose();
    },
  });
  const form = useFormik({
    initialValues: { password: "" },
    validationSchema: resetPasswordSchema,
    onSubmit: ({ password }) => reset.mutate(password),
  });

  return (
    <Modal open onOpenChange={onClose} title={`New password for ${account.name}`}>
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        <p className="text-sm leading-6 text-muted-foreground">
          The account is logged out on every device and must choose its own password at the next
          login.
        </p>
        <Field form={form} name="password" label="New password">
          <PasswordInput
            id="password"
            autoFocus
            autoComplete="new-password"
            {...form.getFieldProps("password")}
          />
        </Field>
        <p className="-mt-2 text-xs text-muted-foreground">{PASSWORD_HINT}</p>
        <DialogButtons onClose={onClose} loading={reset.isPending} label="Set password" />
      </form>
    </Modal>
  );
}
```

- [ ] **Step 2: Add the route**

In `frontend/src/App.tsx` add below `// Page imports`:

```tsx
import { AccountsPage } from "@/pages/leader/accounts";
```

and replace `{/* Leader pages */}` with:

```tsx
              <Route path="/accounts" element={<AccountsPage />} />
              {/* Leader pages */}
```

- [ ] **Step 3: Run the whole check**

```bash
cd /d/ds-project/frontend && npm run check
```

Expected: no ESLint errors, `tsc` silent, `Tests  23 passed (23)`.

- [ ] **Step 4: Look at it (needs the backend)**

Expected: the leader's own row says "(you)" with no buttons. Adding a rider with a weak password shows the rule under the field; with a used email, the server's 409 toast. A new rider logging in is sent to `/change-password`. Disabling asks first; the row turns "Disabled" and "Enable" brings it back.

- [ ] **Step 5: Commit**

Update `PROGRESS.md`, then:

```bash
cd /d/ds-project && git add frontend PROGRESS.md && git commit -m "Frontend: leader accounts page (add, disable, enable, new password)"
```

---

### Task 15: Refresh toasts, manifest and icons

**Files:**
- Create: `frontend/src/lib/news.ts`, `frontend/src/lib/news.test.ts`, `frontend/src/components/app/watchers.tsx`, `frontend/public/manifest.webmanifest`, `frontend/scripts/make-icons.ps1`, `frontend/public/icon-192.png`, `frontend/public/icon-512.png` (generated)
- Modify: `frontend/src/components/app/shell.tsx`, `frontend/index.html`

**Interfaces:**
- `news.ts`: `openOrderIds(data: MyTrip): number[]`, `gainedOrder(before: number[] | undefined, now: number[]): boolean`.
- `watchers.tsx`: `RiderWatcher()`, `LeaderWatcher()`; both render nothing and share the trip and Today queries (same keys), so they add no request when those pages are open. The 30-second refetch itself was set globally in Task 4 (`refetchInterval: 30_000`, `refetchOnWindowFocus: true`).

- [ ] **Step 1: Write the failing test `frontend/src/lib/news.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { gainedOrder, openOrderIds } from "./news";
import type { MyTrip, OrderView } from "./types";

const order = (id: number, status: OrderView["status"]): OrderView => ({
  id,
  createdAt: "2026-12-07T08:00:00Z",
  status,
  customer: { id: 1, name: "Mona Ali", phone: "01000000000" },
  placeId: 1,
  placeName: "El Dahar",
  address: "Street 5",
  description: "Medicine",
  price: 100,
  deliveryFee: 21,
  total: 121,
  distanceKm: 3,
  prepaid: false,
  rider: { id: "r1", name: "Rider One" },
  collectedAmount: null,
  deliveredAt: null,
  cancelledAt: null,
  notDeliveredReason: null,
  tripStop: null,
});

describe("new order detection", () => {
  it("counts the trip's undelivered orders and the waiting ones", () => {
    const data: MyTrip = {
      trip: {
        id: 1,
        startedAt: "2026-12-07T09:00:00Z",
        totalKm: 6,
        legs: [],
        stops: [
          {
            number: 1,
            placeId: 1,
            placeName: "El Dahar",
            done: false,
            orders: [order(1, "Delivered"), order(2, "WithRider")],
          },
        ],
      },
      waiting: [order(3, "WithRider")],
    };
    expect(openOrderIds(data)).toEqual([2, 3]);
    expect(openOrderIds({ trip: null, waiting: [] })).toEqual([]);
  });

  it("speaks only when an id appears that was not there before", () => {
    expect(gainedOrder(undefined, [1, 2])).toBe(false);
    expect(gainedOrder([1, 2], [1, 2])).toBe(false);
    expect(gainedOrder([1, 2], [2])).toBe(false);
    expect(gainedOrder([1], [1, 3])).toBe(true);
  });
});
```

- [ ] **Step 2: Run it and see it fail**

```bash
cd /d/ds-project/frontend && npx vitest run src/lib/news.test.ts
```

Expected: FAIL, `Failed to resolve import "./news"`.

- [ ] **Step 3: Write `frontend/src/lib/news.ts`**

```ts
import type { MyTrip } from "./types";

/** Every order the rider still has to deliver: those in the trip and those waiting for the next. */
export function openOrderIds(data: MyTrip) {
  const inTrip =
    data.trip?.stops.flatMap((stop) => stop.orders).filter((o) => o.status === "WithRider") ?? [];
  return [...inTrip, ...data.waiting].map((o) => o.id);
}

/** True when `now` has an id that `before` lacked. The first look (no `before`) never counts. */
export function gainedOrder(before: number[] | undefined, now: number[]) {
  return before !== undefined && now.some((id) => !before.includes(id));
}
```

- [ ] **Step 4: Run the test and see it pass**

```bash
cd /d/ds-project/frontend && npx vitest run src/lib/news.test.ts
```

Expected: `Tests  2 passed (2)`.

- [ ] **Step 5: Write `frontend/src/components/app/watchers.tsx`**

```tsx
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { gainedOrder, openOrderIds } from "@/lib/news";
import { myTripQuery, todayQuery } from "@/lib/queries";

/** "New order for you" when the rider's open orders gain one. */
export function RiderWatcher() {
  const { data } = useQuery(myTripQuery);
  const seen = useRef<number[] | undefined>(undefined);
  useEffect(() => {
    if (!data) return;
    const ids = openOrderIds(data);
    if (gainedOrder(seen.current, ids)) toast.info("New order for you");
    seen.current = ids;
  }, [data]);
  return null;
}

/** "An order was sent back" when the leader's sent-back count grows. */
export function LeaderWatcher() {
  const { data } = useQuery(todayQuery);
  const seen = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!data) return;
    if (seen.current !== undefined && data.sentBack > seen.current)
      toast.warning("An order was sent back");
    seen.current = data.sentBack;
  }, [data]);
  return null;
}
```

- [ ] **Step 6: Mount the watchers in the shell**

In `frontend/src/components/app/shell.tsx` make three replacements.

Replace

```tsx
import { Button, buttonVariants } from "@/components/ui/button";
```

with

```tsx
import { LeaderWatcher, RiderWatcher } from "@/components/app/watchers";
import { Button, buttonVariants } from "@/components/ui/button";
```

Replace

```tsx
export function Shell() {
  const [menuOpen, setMenuOpen] = useState(false);
```

with

```tsx
export function Shell() {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
```

Replace

```tsx
          <Outlet />
        </main>
      </div>
```

with

```tsx
          <Outlet />
        </main>
      </div>
      {user?.role === "Rider" && <RiderWatcher />}
      {user?.role === "Leader" && <LeaderWatcher />}
```

- [ ] **Step 7: Write `frontend/public/manifest.webmanifest`**

```json
{
  "name": "Wassal",
  "short_name": "Wassal",
  "description": "Orders, riders and trips for a shop in Hurghada.",
  "start_url": "/",
  "scope": "/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#1f6fba",
  "icons": [
    { "src": "/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
    { "src": "/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
    { "src": "/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

No service worker: Wassal does not work offline (design 6.6).

- [ ] **Step 8: Link it from `frontend/index.html`**

Replace

```html
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
```

with

```html
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="manifest" href="/manifest.webmanifest" />
    <link rel="apple-touch-icon" href="/icon-192.png" />
```

- [ ] **Step 9: Write `frontend/scripts/make-icons.ps1` and run it**

```powershell
# Draws Wassal's two app icons (a white W on the brand blue) into public\.
# Run: powershell -NoProfile -ExecutionPolicy Bypass -File frontend\scripts\make-icons.ps1
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$public = Join-Path (Split-Path $PSScriptRoot) 'public'
foreach ($size in 192, 512) {
    $bitmap = New-Object System.Drawing.Bitmap $size, $size
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
    # A full square: the phone cuts its own shape ("maskable"); the W stays inside the safe zone.
    $graphics.Clear([System.Drawing.ColorTranslator]::FromHtml('#1f6fba'))
    $font = New-Object System.Drawing.Font 'Segoe UI', ([single]($size * 0.42)), ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
    $format = New-Object System.Drawing.StringFormat
    $format.Alignment = [System.Drawing.StringAlignment]::Center
    $format.LineAlignment = [System.Drawing.StringAlignment]::Center
    $box = New-Object System.Drawing.RectangleF 0, 0, $size, $size
    $graphics.DrawString('W', $font, [System.Drawing.Brushes]::White, $box, $format)
    $path = Join-Path $public "icon-$size.png"
    $bitmap.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    $font.Dispose(); $format.Dispose(); $graphics.Dispose(); $bitmap.Dispose()
    Write-Host "Wrote $path"
}
```

```bash
cd /d/ds-project && powershell -NoProfile -ExecutionPolicy Bypass -File frontend/scripts/make-icons.ps1
```

Expected: `Wrote D:\ds-project\frontend\public\icon-192.png` and `...icon-512.png`. Check the sizes in PowerShell:

```powershell
Add-Type -AssemblyName System.Drawing; foreach ($s in 192, 512) { $i = [System.Drawing.Image]::FromFile("D:\ds-project\frontend\public\icon-$s.png"); "$s -> $($i.Width)x$($i.Height)"; $i.Dispose() }
```

Expected: `192 -> 192x192` and `512 -> 512x512`. Open `icon-512.png` with the Read tool: a centred white W on blue.

- [ ] **Step 10: Run the whole check**

```bash
cd /d/ds-project/frontend && npm run check
```

Expected: no ESLint errors, `tsc` silent, `Tests  25 passed (25)`.

- [ ] **Step 11: Look at it (needs the backend)**

Expected: with a rider's `/trip` open in one window and the leader's `/assign` in another, assigning one more order to that rider shows "New order for you" on the rider's side within 30 seconds (or at once when the rider's window regains focus). A rider sending an order back shows "An order was sent back" on any leader page. Chrome DevTools → Application → Manifest shows Wassal, both icons and no errors.

- [ ] **Step 12: Commit**

Update `PROGRESS.md`, then:

```bash
cd /d/ds-project && git add frontend PROGRESS.md && git commit -m "Frontend: new-order and sent-back toasts, web manifest and app icons"
```

---

### Task 16: Full check and browser walk-through

**Files:** none new (fixes go where the walk-through finds a fault, each with its own commit).

**Needs:** the backend from the backend plan running locally on 5250 against the shared database, and Seif for the first leader's login (the agent never types Seif's own passwords; riders made in this check use throwaway passwords that are not written down anywhere).

- [ ] **Step 1: Automated checks**

```bash
cd /d/ds-project/frontend && npm run check && npm run build && (grep -rl "localhost:5250" dist || echo "no backend address in the build") && (grep -rnE "localStorage|sessionStorage|document\.cookie" src || echo "no token storage")
```

Expected: `Tests  25 passed (25)`, `✓ built in …`, then `no backend address in the build` and `no token storage`.

- [ ] **Step 2: Walk through it in the browser**

`cd /d/ds-project/backend && dotnet run` in one terminal, `cd /d/ds-project/frontend && npm run dev` in another, then `http://localhost:5174`. Riders are checked at 375 × 812 in DevTools' device mode. Tick each item only when seen:

- [ ] First login of the first leader goes to "Change your password"; after it, `/today`.
- [ ] Accounts: add Rider A and Rider B; each one's first login is forced to change the password.
- [ ] New order for the demo mobile `01000000000`: name, area and address fill in, the fee and km appear; New order for an unknown mobile: the name field appears and the customer is created with the order.
- [ ] Assign: orders in two areas to Rider A; one of them moved to Rider B.
- [ ] Rider A: "Start trip"; the next stop is large, the stop numbers on the map follow the list, the trip's roads are drawn, the km total shows.
- [ ] Deliver a cash order (total filled in, changed once) and a prepaid order ("Prepaid: collect nothing"); the stop gets its tick when all its orders are done.
- [ ] "Not delivered" with a reason: the leader sees "An order was sent back" and the reason on Assign and Orders.
- [ ] Leader: cancel an order; "Undo delivered" on one; "Fix amount" on another; Today's numbers and Reports (rider money today, daily sales) agree with what was done.
- [ ] Rider A opening `/today` sees "This page is not for your account". (A rider getting 404 on another rider's order is checked by the backend's `api-check.ps1`.)
- [ ] Disable Rider B while B is logged in: B is on `/login` within 15 minutes (at once after a page reload).
- [ ] Close the browser and open it again: Rider A is still logged in.
- [ ] Map page: Shop → Makadi 41 km; Prim and Kruskal both 76 km with 14 roads.
- [ ] "New order for you" appears for Rider A when an order is assigned during the trip, and the order sits under "Waiting for your next trip".

- [ ] **Step 3: Record the result**

Update `PROGRESS.md`: each walk-through item `[x]` or `[ ]` with what failed. Commit:

```bash
cd /d/ds-project && git add PROGRESS.md && git commit -m "Frontend: local walk-through against the API"
```

---

### Task 17: Deploy script

**Files:**
- Create: `deploy/deploy.ps1`, `deploy/api-settings.example.json`

**Interfaces:** `deploy\deploy.ps1 [-BuildOnly]`. Reads `deploy/api-settings.json` (keys of the example file) and the one `deploy/*.publishsettings` file. Writes `appsettings.Production.json` only into the temporary publish folder `%TEMP%\wassal-site`, never into the repo.

**Needs:** `backend/Wassal.csproj` from the backend plan. The real publish (Step 5) also needs, from Seif: the MonsterASP site with its `.publishsettings` in `deploy/`, a new SQL Server database there, and `deploy/api-settings.json` filled in.

- [ ] **Step 1: Write `deploy/api-settings.example.json`**

```json
{
  "ConnectionString": "",
  "JwtKey": "",
  "FirstLeaderName": "",
  "FirstLeaderEmail": "",
  "FirstLeaderPassword": ""
}
```

To use it: copy it to `deploy/api-settings.json` and fill it in. `JwtKey` may stay empty: the script then makes one and saves it.

- [ ] **Step 2: Write `deploy/deploy.ps1`** (built from HHMS's `deploy/deploy-api.ps1`)

```powershell
# Builds Wassal (API + app) and publishes it to MonsterASP with Web Deploy.
#   .\deploy\deploy.ps1             build and publish
#   .\deploy\deploy.ps1 -BuildOnly  build into %TEMP%\wassal-site and stop, to try it locally
# Publishing needs deploy\api-settings.json (copy api-settings.example.json and fill it in) and the
# site's .publishsettings file from the MonsterASP panel in deploy\. Both hold passwords: git
# ignores them, and they are never handed in or sent to anyone.
param([switch]$BuildOnly)
$ErrorActionPreference = 'Stop'

function Invoke-Step([scriptblock]$Command, [string]$Failure) {
    $ErrorActionPreference = 'Continue'
    & $Command
    if ($LASTEXITCODE) { throw "$Failure (exit code $LASTEXITCODE)" }
}

$here = $PSScriptRoot
$repo = Split-Path $here
$out = Join-Path $env:TEMP 'wassal-site'
if (Test-Path $out) { Remove-Item $out -Recurse -Force }

# 1. The API
Invoke-Step { dotnet publish (Join-Path $repo 'backend') -c Release -o $out } 'dotnet publish failed'

# 2. The app, served from the API's wwwroot
Push-Location (Join-Path $repo 'frontend')
try {
    if (-not (Test-Path node_modules)) { Invoke-Step { npm ci } 'npm ci failed' }
    Invoke-Step { npm run build } 'npm run build failed'
} finally {
    Pop-Location
}
$wwwroot = Join-Path $out 'wwwroot'
New-Item -ItemType Directory -Force $wwwroot | Out-Null
Copy-Item (Join-Path $repo 'frontend\dist\*') $wwwroot -Recurse -Force

# 3. Stop here to try the site locally
if ($BuildOnly) { Write-Host "Built in $out"; return }

# 4. The server's secrets, written only into the publish folder
$settingsPath = Join-Path $here 'api-settings.json'
if (-not (Test-Path $settingsPath)) {
    throw "Missing $settingsPath. Copy api-settings.example.json to api-settings.json and fill it in."
}
$settings = Get-Content $settingsPath -Raw | ConvertFrom-Json
foreach ($key in 'ConnectionString', 'FirstLeaderName', 'FirstLeaderEmail', 'FirstLeaderPassword') {
    if (-not $settings.$key) { throw "api-settings.json: $key is empty." }
}
if (-not $settings.JwtKey) {
    $bytes = New-Object byte[] 48
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    $settings.JwtKey = [Convert]::ToBase64String($bytes)
    $settings | ConvertTo-Json | Set-Content $settingsPath -Encoding utf8
    Write-Host 'Made a new JwtKey and saved it in api-settings.json.'
}
$production = @{
    ConnectionStrings        = @{ DefaultConnection = $settings.ConnectionString }
    Jwt                      = @{ Key = $settings.JwtKey }
    FirstLeader              = @{
        Name     = $settings.FirstLeaderName
        Email    = $settings.FirstLeaderEmail
        Password = $settings.FirstLeaderPassword
    }
    MigrateDatabaseOnStartup = $true
}
$production | ConvertTo-Json -Depth 4 | Set-Content (Join-Path $out 'appsettings.Production.json') -Encoding utf8

# 5. Web Deploy with the MonsterASP publish profile
$profileFile = Get-ChildItem $here -Filter *.publishsettings | Select-Object -First 1
if (-not $profileFile) { throw "Put the site's .publishsettings file (MonsterASP panel) in $here." }
$publish = ([xml](Get-Content $profileFile.FullName -Raw)).publishData.publishProfile |
    Where-Object { $_.publishMethod -eq 'MSDeploy' } | Select-Object -First 1
$msdeploy = 'C:\Program Files\IIS\Microsoft Web Deploy V3\msdeploy.exe'
if (-not (Test-Path $msdeploy)) { throw "Web Deploy is not installed: $msdeploy" }
$server = $publish.publishUrl
if ($server -notmatch ':\d+$') { $server = "${server}:8172" }
$site = $publish.msdeploySite
Invoke-Step {
    & $msdeploy -verb:sync "-source:contentPath=$out" "-dest:contentPath=$site,computerName=https://$server/msdeploy.axd?site=$site,userName=$($publish.userName),password=$($publish.userPWD),authType=Basic" -allowUntrusted -enableRule:AppOffline
} 'Web Deploy failed'
Write-Host "Deployed to $($publish.destinationAppUrl)"
```

- [ ] **Step 3: Check that git keeps the secrets out**

```bash
cd /d/ds-project && git check-ignore -v deploy/api-settings.json deploy/wassal.publishsettings backend/appsettings.Production.json
```

Expected: three lines, each naming the `.gitignore` rule that ignores it (`deploy/api-settings.json`, `*.publishsettings`, `appsettings.Production.json`).

- [ ] **Step 4: Build only and try the built site**

```bash
cd /d/ds-project && powershell -NoProfile -ExecutionPolicy Bypass -File deploy/deploy.ps1 -BuildOnly && ls "$TEMP/wassal-site/wwwroot" && ls "$TEMP/wassal-site/Wassal.dll"
```

Expected: ends with `Built in C:\Users\…\Temp\wassal-site`; `wwwroot` lists `index.html`, `manifest.webmanifest`, `icon-192.png`, `icon-512.png`, `favicon.svg`, `assets`; `Wassal.dll` exists. No `appsettings.Production.json` was written.

Then run it in PowerShell (Development, so the user secrets are read), in the background:

```powershell
$env:ASPNETCORE_ENVIRONMENT = 'Development'; Set-Location "$env:TEMP\wassal-site"; dotnet Wassal.dll --urls http://localhost:5300
```

Expected in the browser: `http://localhost:5300` shows the login page; `http://localhost:5300/trip` (a deep link) also loads the app; `http://localhost:5300/manifest.webmanifest` returns the JSON (not 404; if it is 404, the backend's static files need the `.webmanifest` content type, a one-line `FileExtensionContentTypeProvider` mapping in `Program.cs`); `http://localhost:5300/api/v1/map` answers 401, not HTML. Stop the process afterwards.

- [ ] **Step 5: Publish (blocked until Seif's MonsterASP items exist)**

Only when `deploy/api-settings.json` and a `deploy/*.publishsettings` file exist:

```bash
cd /d/ds-project && powershell -NoProfile -ExecutionPolicy Bypass -File deploy/deploy.ps1
```

Expected: msdeploy prints `Total changes: …` and the script ends with `Deployed to http://wassal.runasp.net` (or the address MonsterASP gave). Then on the live link: the login page, the first leader's forced password change, a quick repeat of Task 16's list, and on a real phone "Add to Home screen" opens Wassal full-screen with the W icon. If the files are missing, mark this step `[!]` in `PROGRESS.md` ("waiting on Seif: MonsterASP site, `.publishsettings`, database, `api-settings.json`") and go on.

- [ ] **Step 6: Commit**

Update `PROGRESS.md`, then:

```bash
cd /d/ds-project && git add deploy/deploy.ps1 deploy/api-settings.example.json PROGRESS.md && git status --short deploy && git commit -m "Deploy: build API and app together, publish to MonsterASP with Web Deploy"
```

Expected: `git status --short deploy` lists only `deploy.ps1` and `api-settings.example.json` as added; never `api-settings.json` or a `.publishsettings` file.

---

### Task 18: Bring the SRS up to date with the code

The SRS for Wassal was written on 2026-12-08, before the build: `SRS.md`, its four diagrams in `docs/srs/`, and `SRS.pdf`, which `docs/srs/build-pdf.py` makes from them. This task changes it only where the built code differs from what it says.

**Files:**
- Modify: `SRS.md` (only where the code differs), `SRS.pdf` (made again)

- [ ] **Step 1: Compare the SRS with the code as built**

```bash
cd /d/ds-project && ls backend backend/Controllers backend/Data frontend/src/lib frontend/src/pages/rider frontend/src/pages/leader
```

Check sections 7 (API), 11 (Code map) and 12 (Running it) of `SRS.md` against the code: file names, endpoints, ports and commands. Where they differ, change `SRS.md` to match the code. Then change the status line at the top to say the app is built, and drop "These steps work once the build is done" from section 12.

- [ ] **Step 2: Make the PDF again and look at it**

```bash
cd /d/ds-project && py -m pip install --user -q markdown && py docs/srs/build-pdf.py
```

Expected: `Wrote D:\ds-project\SRS.pdf`. Open `SRS.pdf` with the Read tool (`pages: "1-4"`, then the pages with sections 7, 11 and 12): the four diagrams show, the tables have borders, and the footer says "Page n of m".

- [ ] **Step 3: Commit**

Update `PROGRESS.md` (Documents → SRS `[x]`), then:

```bash
cd /d/ds-project && git add SRS.md SRS.pdf PROGRESS.md && git commit -m "SRS brought up to date with the built app"
```

---

## Spec coverage

| Spec | Where |
|---|---|
| 6.1 Technologies, HHMS versions, no js-cookie, no Lovable | Task 1 |
| 6.2 Look: HHMS styles and UI pieces, shell with role links, phone side menu, native `<dialog>`, skeletons, error toasts | Tasks 1, 4, 5 (`Loading`), 4 (`QueryCache`/`MutationCache` toasts) |
| 6.3 axios at `/api/v1` with credentials, token in memory, one shared refresh on 401, refresh on load, role routes, forced password change | Tasks 2, 4 |
| 6.4 Everyone: `/login`, `/change-password`, `/` | Task 4 |
| 6.4 Rider: `/trip` (next stop, call, Google Maps, delivered with amount, prepaid, not delivered with reason, stops ticked, map, start trip, waiting box) | Task 7 |
| 6.4 Rider: `/history`, `/account` | Task 8 |
| 6.4 Leader: `/today`, `/orders` (+ new-order form), `/assign`, `/customers`, `/reports`, `/map`, `/accounts` | Tasks 9, 10, 11, 12, 13, 6, 14 |
| 6.5 `CityMap` plain SVG, `map-layout.ts` positions, shop in another colour | Tasks 5, 6, 7 |
| 6.6 30-second refetch and on focus | Task 4 (`defaultOptions`) |
| 6.6 "New order for you", "An order was sent back" | Task 15 |
| 6.6 Manifest, 192/512 icons, no service worker | Task 15 |
| 7 Deploy: publish, build, wwwroot, `-BuildOnly`, production settings, Web Deploy with AppOffline, secrets kept out of git | Task 17 |
| 8 Frontend tests: refresh single-flight, Yup rules of each form, route → highlighted roads | Tasks 2, 3, 5 (plus Cairo day in Task 1, new-order detection in Task 15) |
| 8 Browser checks, locally then on the live link | Tasks 16, 17 |
| 9 `SRS.md` rewritten, `SRS.pdf` made again; `PROGRESS.md` as each part lands | Task 18; every task's commit step |
