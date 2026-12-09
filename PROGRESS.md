# PROGRESS — Data Structures II course project

Marks: `[x]` done and verified · `[~]` in progress · `[ ]` not started · `[!]` blocked

## 🆕 What changed in this update

_2026-12-09 (seventy-fourth update): the 7 sample customers are back, on the live site too (Seif)._

- **Why:** Seif: "رجع الseed data". Asked which, he chose the 7 sample customers, not the deleted data from the backup.
- **Code (#64):** the seeder adds the 7 sample customers with one order each again, which undoes the seeder part of #62. The SRS says so again.
- **Checked on a new empty local database:** 7 customers, 7 orders (#1 Ahmed Hassan, #2 Mona Ali, ...), 15 areas, 21 roads and 1 account. That database was then dropped.
- **Deployed:** `main` at the merge of #64, with `deploy\deploy.ps1`. Seif's choice said to publish.
- **The live database afterwards (read only):**
  - 7 customers and orders #1 to #7, all new and waiting for a rider.
  - 0 trips, 15 areas and 21 roads.
  - The same 3 accounts: Shop Leader, Marwan Saber and Mohammed Hany.
  - The home page answers 200, and open orders need a login (401).
- **Still for Seif:** create the "Seif Ahmed" rider from the Accounts page.

### Seventy-third update (2026-12-09): #61 and #62 are live, and the live data is wiped

_#61 and #62 are live, and the live data is wiped except the leader and the riders (Seif)._

- **Seif's answers:**
  - Hama Hany is Mohammed Hany.
  - Publish first, then wipe.
- **Deployed:** `main` at the merge of #62, with `deploy\deploy.ps1`. That is the second cleanup, the new `Graph.cs`, and the seeder without sample customers.
- **Checked over HTTPS, without logging in:**
  - The site serves the same CSS file as the local build.
  - The API description has 28 paths, and `/api/v1/auth/me` answers 404.
  - Open orders need a login (401), and a wrong login is refused (401).
  - `http://` still sends to `https://`, and the shorter manifest is served.
- **Live data wiped, in one transaction:**
  - Deleted: 14 customers, 21 orders, 21 trips, and the rider accounts Mohamed Ali and Walkthrough Rider (with their 3 login sessions).
  - Kept: the map (15 areas, 21 roads), Shop Leader, Marwan Saber, and Hama Hany, renamed Mohammed Hany (same email and password).
  - Order, trip and customer numbers start again from 1.
- **Backup of what was deleted:** `D:\wassal-backups\live-data-2026-12-09.json`, outside the repository, never committed. It holds customer names, phone numbers and addresses, but no passwords.
- **Left for Seif:** create the "Seif Ahmed" rider from the Accounts page, so that he chooses its email and password.

### Seventy-second update (2026-12-09): the app no longer adds sample customers

_The app no longer adds sample customers; wiping the live data waited on two answers from Seif (answered in the seventy-third update)._

- **Why:** Seif: "امسح كل الseed data ما عدا حساب الليدر و 3 حسابات drivers: Seif Ahmed, Mohammed Hany, Marwan Saber".
- **Code:** `DbSeeder` no longer adds the 7 sample customers and their orders. It still adds the roles, the map (15 areas, 21 roads) and the first leader. The SRS says so.
- **Checked:** the backend was started on a new, empty local database. It holds 0 customers, 0 orders, 15 areas, 21 roads and 1 account (the leader). That database was then dropped.
- **The live database now (read only, nothing changed):**
  - 14 customers, 21 orders, 21 trips and 19 login sessions.
  - 5 accounts: Shop Leader, and the riders Hama Hany, Marwan Saber, Mohamed Ali and Walkthrough Rider.
  - There is no "Seif Ahmed" and no "Mohammed Hany".
- **Waits on Seif:**
  - Which riders stay.
  - A yes to delete every customer, order and trip on the live site. They cannot be brought back.
  - "انشر" first: otherwise the old code adds the 7 sample customers again the next time the site restarts.

### Seventy-first update (2026-12-09): a second line-by-line cleanup, and the graph written like Seif's CP notebook

_A second line-by-line cleanup, and the graph written like Seif's CP notebook (Seif)._

- **Second cleanup (Seif: "check all the codes, line by line, remove any unnecessary code"):** every file read again, line by line.
  - Backend: 22 files, 128 lines out and 93 in (the graph rewrite included).
    - Settings that only repeated the defaults went: the password rules, the log level, the project namespace.
    - Code that could never matter went: checks that cannot fail, extra steps, and a second database query in the riders report.
    - The login token no longer carries the name and email, which nothing read.
  - Frontend: 37 files, 222 lines out and 136 in.
    - Styles that repeated the base rules went.
    - Unused props and fields went, and copies were merged into one.
    - The unused `globals` package went.
    - The look is the same: the built CSS only lost the rules nobody used.
- **Removed at Seif's word ("شيلهم الاتنين"):** `GET /api/v1/auth/me`, which no page called, and `expiresAt` in the login answer, which nothing read. The API check now takes the leader's details from the login answer.
- **`Graph.cs` in the style of `D:\CP-References\CP-Reference.pdf` (Seif):**
  - An adjacency list (`adj` of `{v, w}`) replaces the matrix. The names follow the notebook: `INF`, `dist`, `par`, `src`, `pq`, `u`, `v`, `w`, `d`.
  - Dijkstra is the notebook's version: a priority queue, and a stale entry is skipped (`if (d > dist[u]) continue;`).
  - The notebook has no Prim, only Kruskal, so Prim is written as Dijkstra's twin: a priority queue, `key`, `par` and `vis`. The only difference is the test: `w < key[v]` instead of `d + w < dist[v]`.
  - The code has no comments, unlike the notebook, because Seif removed every comment earlier.
- **Checked, locally:**
  - The new graph code against the old one:
    - Same distances from every area, on the city and on 300 random graphs, and every route has its stated length.
    - Same tree weight for Prim every time.
    - Of 2,000 random trips on the city, 1,995 are the same and 5 are shorter because ties break differently; none is longer.
    - The SRS example is still A, B, C = 12 km.
  - `dotnet build` with 0 warnings. `api-check.ps1` passes all 49 checks; there are 49 instead of 50 because two checks became one, and nothing was dropped. The API description has 28 paths.
  - `npm run check`: 32 tests pass, with the same 3 old warnings, and `npm run build` works.
  - A browser walk-through as a new test leader (laptop size) and a new test rider (phone size):
    - The leader pages: Today, Map (Shop to Makadi is still 55 km), the New order dialog, the Reports calendar, and Assign.
    - The rider's trip, planned by the new code: 4 stops, 163 km, with an address on every stop. One delivery was confirmed.
- **SRS:** section 5 now says "adjacency list" and "priority queue", explains that Dijkstra and Prim differ in one line, and 5.3 notes the change. `GET /auth/me` is out of the API table. The PDF is made again.
- **Waiting on Seif:** the frontend review lists six whole features that may not be needed. Nothing was removed; Seif decides:
  - the Map page;
  - folding the sidebar on a laptop;
  - the laptop profile menu;
  - the rider's Account page;
  - the separate page sizes on phones;
  - the trip progress card.
- **Not live yet:** waits for Seif's "انشر".

### Seventieth update (2026-12-09): #59 is live

_#59 is live, at Seif's "انشر"._

- **Deployed:** `main` at the merge of #59, with `deploy\deploy.ps1`: Kruskal and `/api/v1/map/network` removed.
- **Checked over HTTPS, without logging in:**
  - The API description has 29 paths, with no network endpoint and no Kruskal; the route endpoint is still there.
  - `/api/v1/map/network` answers 404, while `/api/v1/map/route` still answers 401 without a login, so only the network endpoint is gone.
  - A wrong login is refused (401), Swagger answers, and `http://` still sends to `https://`.
- **Everything merged into `main` is on the live site.**

### Sixty-ninth update (2026-12-09): Kruskal is removed; Prim does the same job

_Kruskal is removed; Prim does the same job (Seif)._

- **Why:** Seif: "شيل kruskal طالما prim بيعمل نفس الحاجة". Both gave the same tree of the whole city (14 roads, 106 km).
- **Removed:**
  - `Graph.Kruskal()` in `backend/Algorithms/Graph.cs`.
  - `GET /api/v1/map/network`, which only showed Prim and Kruskal side by side. No page and no check called it.
- **Stays:** Prim, which builds the tree that orders the rider's stops, and Dijkstra.
- **SRS:** Kruskal and the network endpoint are out of section 5, FR12 and the API table; section 5.3 ("What was removed") says why. The PDF is made again.
- **Checked:** `dotnet build` with 0 warnings; `api-check.ps1` against the local backend passes all 50 checks; the API description has 29 paths, and `/map/network` answers 404; the route from the shop to Makadi is still 55 km.
- **Not live yet:** waits for Seif's "انشر" (live in the seventieth update).

### Sixty-eighth update (2026-12-09): #57 is live

_#57 is live, at Seif's "انشر"._

- **Deployed:** `main` at the merge of #57, with `deploy\deploy.ps1`: the rider sees the address on every order.
- **Checked over HTTPS, without logging in:**
  - The served app has the three new address lines: under each route stop, in the order lists, and in History.
  - The API answers: a wrong login is refused (401), and open orders still need a login (401). `http://` still sends to `https://`.
- **Not seen live:** a rider's real trip page, because Claude does not log in to the live site.
- **Everything merged into `main` is on the live site** (until the sixty-ninth update; live again in the seventieth).

### Sixty-seventh update (2026-12-09): the rider sees the address on every order

_The rider sees the address on every order (Seif)._

- **Why:** Seif: the rider must see the address. It was only on the next stop's card.
- **Now the address also shows:**
  - In the order list before the trip starts.
  - Under each stop in "Route stops", next to the customer's name.
  - In "Waiting for your next trip".
  - In History, under the customer's name, before the area.
- **Checked:** the local trip and History pages on a phone, with a trip of 3 stops and one waiting order; `npm run check` passes 32 tests. The SRS says it too.
- **Not live yet:** waits for Seif's "انشر" (live in the sixty-eighth update).

### Sixty-sixth update (2026-12-09): #55 is live

_#55 is live, at Seif's "publish"._

- **Deployed:** `main` at the merge of #55, with `deploy\deploy.ps1`: the code cleanup.
- **Checked over HTTPS, without logging in:**
  - The served app has no "Request access" page any more, and still has the login picture and the "New order for you" and "An order was sent back" toasts.
  - The API started on the live database: a wrong login is refused (401), and open orders still need a login (401).
  - Swagger answers, and `/openapi/v1.json` has the same 30 paths. `http://` still sends to `https://`.
- **Not seen live:** a real login and the fees on the live pages, because Claude does not log in to the live site.
- **Everything merged into `main` is on the live site** (until the sixty-seventh update; live again in the sixty-eighth).

### Sixty-fifth update (2026-12-09): the code is cleaned up: no comments, nothing unused, shorter

_The code is cleaned up: no comments, nothing unused, shorter (Seif)._

- **Why:** Seif asked for the code to be cleaned, every comment removed, and everything simplified and shortened, dropping any part the program does not need.
- **Removed parts:**
  - The "Request access" page (`/register`) and the link to it under the login form. It only said "ask your leader"; `/register` is now the 404 page.
  - The build plans and the first design in `docs/superpowers/` (8,867 lines). The SRS stays.
  - `frontend/scripts/make-icons.ps1`. The icons it made stay in `public/`.
- **Kept on purpose:** Kruskal and `/api/v1/map/network`, the Swagger page, the calendar, and the tests. Claude asked Seif about these; the question was cut off, so Claude kept them, as it had recommended.
- **Comments:** none left in the backend, the frontend, `deploy.ps1` or `api-check.ps1`. The EF migrations are generated files and are untouched.
- **Backend:** 680 lines out, 243 in.
  - The 7 files in `Data/Configurations/` are now one `OnModelCreating` in `AppDbContext.cs`; `Common/OpenApiSetup.cs` is now in `Program.cs`.
  - Unused code removed: the `TripPlan` record, `CityMap.IsPlace`, the copied view classes, and the `EntityFrameworkCore.Tools` package (`dotnet ef` still works).
  - Settings that never changed are now constants with the same values: the fee (15 + 2 × km), the token times (15 minutes, 7 days), the token issuer. `appsettings.json` keeps only logging. Secrets still come from user secrets and the deploy script.
  - The database model is unchanged: EF finds no change against the last migration.
- **Frontend:** 1,084 lines out, 492 in; `src/` went from 54 to 45 files.
  - Small files merged into the files that use them (label, textarea, password input and skeleton into `ui/input.tsx` and `common.tsx`; loading, status badge, guard, watchers, vitest config).
  - Unused props, exports, button variants, CSS variables and type fields removed. The toast CSS import went: the toast library already adds it. The CSS download is 60 KB instead of 77 KB.
  - The look and every text stay the same.
- **Checked:**
  - `dotnet build`: 0 warnings. `api-check.ps1` against the local backend: all 50 checks pass. Swagger and `/openapi/v1.json` answer, with the same 30 paths and no route changed.
  - `npm run check`: 32 tests pass. `npm run build` passes.
  - Locally in the browser, as the leader: Today, Orders (date picker, new order form with the fee, form errors), Assign, Customers (add and delete a test customer, with the confirm dialog and toasts), Map, Reports.
  - As a rider on a phone: log in, trip, history, account, change password.
- **Not live yet:** waits for Seif's "انشر" (live in the sixty-sixth update).

### Sixty-fourth update (2026-12-09): #53 is live

_#53 is live, at Seif's "انشر"._

- **Deployed:** `main` at the merge of #53, with `deploy\deploy.ps1`: the login picture of a delivery rider.
- **Checked over HTTPS, without logging in:** the served app has the new picture and not the drone view; the picture itself loads (200); open orders still need a login (401), and `http://` still sends to `https://`.
- **Everything merged into `main` is on the live site** (until the sixty-fifth update; live again in the sixty-sixth).

### Sixty-third update (2026-12-09): the login picture shows a delivery rider

_The login picture shows a delivery rider (Seif)._

- **Why:** Seif wanted the picture on the login page to be about what Wassal does. It was a drone view of Hurghada.
- **Now:** a delivery rider on a red scooter with a delivery box (Rowan Freeman on Unsplash; the Unsplash License needs no credit). It is on every page that uses the same card: log in, request access, first password, and "Can't reach Wassal".
- **On a phone:** the picture is a short strip, so the small tagline under the headline is hidden there; otherwise it covered the rider. Laptops still show it.
- **Checked:** the local login page on a laptop and a phone; `npm run check` passes 32 tests.
- **Not live yet:** waits for Seif's "انشر" (live in the sixty-fourth update).

### Sixty-second update (2026-12-09): #49 to #51 are live

_#49 to #51 are live, at Seif's "انشر"._

- **Deployed:** `main` at the merge of #51, with `deploy\deploy.ps1`. The table colours went live: a solid green header with white text, and a bright mint row under the mouse (#49 to #51; #49 and #50 were the steps on the way).
- **Checked over HTTPS, without logging in:**
  - The served app has the green header and the mint hover, and none of the earlier tries (the lime hover, the grey-green header).
  - Open orders still need a login (401), and `http://` still sends to `https://`.
- **Everything merged into `main` is on the live site** (until the sixty-third update).

### Sixty-first update (2026-12-09): the hovered row is a bright mint, unlike the pale group rows

_The hovered row is a bright mint, unlike the pale group rows (Seif)._

- **Why:** on Assign, the area rows (El Gouna · 1 order …) are pale green, and the green hover at 18% looked the same next to them (Seif's screenshot).
- **Now:** the row under the mouse is the theme's teal at 50%, a bright mint of the same hue as the app's green. The header stays solid green, and the area rows and Reports totals stay pale green, so all three differ.
- **Checked:** on the local Assign page with the mouse over an order row under an open area; `npm run check` passes 32 tests.
- **Not live yet:** waits for Seif's "انشر" (live in the sixty-second update).

### Sixtieth update (2026-12-09): tables get a solid green header and a clear green hover

_Tables get a solid green header and a clear green hover (Seif). The hover changed in the sixty-first update._

- **Why:** Seif found the light lime hover from the fifty-ninth update too faint, too light and ugly.
- **Now:** every table's header is the app's green (`--primary`) with white text, and the row under the mouse is the same green at 18%. One is dark and one is light, so they no longer look alike, and the hover stays in the app's own green.
- **Checked:** on the local Customers page with the mouse over a row, and the Orders and Assign tables; `npm run check` passes 32 tests.
- **Not live yet:** waits for Seif's "انشر".

### Fifty-ninth update (2026-12-09): a table's header and its hovered row have different colours

_A table's header and its hovered row have different colours (Seif). Replaced in the sixtieth update._

- **Why:** the header used `--muted` and the hovered row `--primary-tint`, and the theme gives both the same pale green, so they looked alike.
- **Now:** the header is grey-green (`--border-strong` at 70%), and the row under the mouse is a light lime (the accent colour at 20%). It is one change in `components/app/table.tsx`, so every table gets it.
- **Checked:** on the local Customers page, with the mouse over a row; `npm run check` passes 32 tests.
- **Not live yet:** waits for Seif's "انشر".

### Fifty-eighth update (2026-12-09): #46 and #47 are live

_#46 and #47 are live, at Seif's "انشر"._

- **Deployed:** `main` at the merge of #47, with `deploy\deploy.ps1`. Two changes went live:
  - #46: the 22 road lengths are Google Maps driving distances.
  - #47: the real street map with every area at its exact point; Hurghada University in the north (21 roads).
- **Checked over HTTPS, without logging in:**
  - The served app has the OpenStreetMap map and its styles, and no "Map center" line.
  - The app started after the deploy (the API answers, and `/api/v1/map` needs a login: 401). The roads are replaced at start-up, before the app answers, so the live database now has the 21 new roads.
  - The API description is complete, open orders still need a login (401), and `http://` still sends to `https://`.
- **Not seen on the live site:** the new fees and the map itself, because Claude does not log in there. Seif can open the Map page to see them: Shop to Makadi should be 55 km.
- **Everything merged into `main` is on the live site** (until the fifty-ninth update).

### Fifty-seventh update (2026-12-09): a real street map, every area at its exact point; Hurghada University in the north

_The map is a real street map with every area at its exact point, and Hurghada University is where it really is (Seif)._

- **Hurghada University moved north (Seif's "yes"):** Google puts it beside El Ahyaa, so its three roads to the south (Mubarak 6, the Airport, Senzo Mall) are gone. It now has two roads, measured on Google Maps: El Ahyaa 7 km and El Gouna 18 km.
  - From the shop it is now 26 km, so the fee is 67 EGP (it was 41 km, 97 EGP). No other area's distance changed.
  - The city has 21 roads now. The cheapest network (Prim and Kruskal) is 14 roads and 106 km.
- **The map is a real map (Seif):** both the leader's Map page and the rider's trip show the real street map of Hurghada (OpenStreetMap, through the small Leaflet library).
  - Each area sits at the exact point its distances were measured from.
  - Each road is a straight line between two areas, with its km. A km label hides while its road is too short on the screen, and comes back when you zoom in.
  - The map fits the route on show (or the rider's trip), and you can zoom in and drag.
  - The OpenStreetMap button and the "Map center" line are gone: the map itself is now OpenStreetMap.
- **The database follows the road list:** on every start the app compares its roads with `MapData.cs` and replaces them when they differ (added, removed or re-measured). Nothing else points at a road, so nothing is lost.
- **Checked, locally:**
  - The app took the new roads: 21 roads, and the university at 26 km and 67 EGP.
  - The full API check passed, and `npm run check` passes 32 tests (the old drawing tests went with the drawing).
  - In the browser, as the local leader: Shop to Marina fits the city streets, and Shop to Makadi fits the whole route.
  - As the local test rider: a trip of three stops shows numbered stops, on a laptop and on a phone.
- **Not live yet:** waits for Seif's "انشر" (live in the fifty-eighth update).

### Fifty-sixth update (2026-12-09): the map's road lengths are real driving distances from Google Maps

_The map's road lengths are real driving distances from Google Maps (Seif)._

- **The 22 roads:** each length is now the distance Google Maps gives by car for its suggested route, rounded to whole km. Before, they were made-up numbers.
  - The shop is Salta3 Burger (Seif's Google Maps link), 220 m from El-Dahar Square, written as 1 km.
  - Each area is one point on Google Maps, named in `backend/Data/MapData.cs` so the measurement can be repeated.
- **New distance and fee from the shop:**

  | Area | km | Fee (EGP) | | Area | km | Fee (EGP) |
  |---|---|---|---|---|---|---|
  | El Dahar | 1 | 17 | | Mubarak 6 | 17 | 49 |
  | El Helal | 2 | 19 | | El Ahyaa | 19 | 53 |
  | Sakkala | 5 | 25 | | Senzo Mall | 28 | 71 |
  | Marina | 6 | 27 | | El Gouna | 33 | 81 |
  | El Kawther | 11 | 37 | | Sahl Hasheesh | 40 | 95 |
  | El Mamsha | 12 | 39 | | Hurghada University | 41 | 97 |
  | Airport | 16 | 47 | | Makadi | 55 | 125 |

- **The database follows:** on every start the app copies the lengths from `MapData.cs` into the database, so the live site gets them at the next deploy. Old orders keep their fee; new orders use the new distances.
- **Open question (settled in the fifty-seventh update):** Google puts Hurghada University in the north, beside El Ahyaa, but the map joined it only to areas in the south.
- **Checked:**
  - `npm run check` passes 38 tests; the drawing test still finds no label over a road or a name with the new numbers.
  - The API check passed on the local database, with Makadi at 55 km and a fee of 125 EGP; the spanning tree is 14 roads and 124 km.
  - The Map page as the local leader: Shop to Makadi shows 55 km, and the drawing shows all 22 new lengths.
- **Not live yet:** waits for Seif's "انشر".

### Fifty-fifth update (2026-12-08): #41 to #44 are live

_#41 to #44 are live, at Seif's "انشر"._

- **Deployed:** `main` at the merge of #44, with `deploy\deploy.ps1`. Four changes went live:
  - #41: button text in the middle of every button; the Accounts field says just "Email".
  - #42: Reports day ranges with Rider and Area filters; Assign's areas open and close, without the hint line; table cells centred; no footer, the © line in the sidebar; the password hint and field errors in line with the labels.
  - #43: the Orders table with one line per cell.
  - #44: the Delivery fees box on the rider's History.
- **Checked over HTTPS, without logging in:**
  - The served app has the new Reports filters, the "No deliveries in these days" message, the Delivery fees box, the opening Assign areas and the centred cells; it has none of "Area and address", "No deliveries that day" or the old top-aligned cells.
  - The API description shows Rider money taking `from`, `to` and `placeId`, and Daily sales taking `from`, `to`, `riderId` and `placeId`.
  - Open orders still need a login (401), and `http://` still sends to `https://`.
- **Everything merged into `main` is on the live site.**

### Fifty-fourth update (2026-12-08): the rider's History shows his delivery fees

_The rider's History shows his delivery fees (Seif)._

- **Rider → History:** a fourth box beside Delivered, Cancelled and Collected: **Delivery fees**, the fee of every order he delivered, prepaid ones included. It is the same sum as his row in Reports → Rider money.
  - On a computer the four boxes sit on one line; on a phone, two by two.
- **Checked:** `npm run check` passes 38 tests. In the browser, as a local test rider with two deliveries: the box shows 126 EGP, the same as his Rider money in Reports.

### Fifty-third update (2026-12-08): the Orders table is lighter

_The Orders table is lighter: one line per cell (Seif: "too crowded")._

- **Orders table:** each cell holds one line now, so every row is one line high.
  - The column "Area and address" is now just "Area".
  - Total shows the total, or "Prepaid". A long order description ends in "…".
  - On hover: the customer's mobile (over the name), the address (over the area), the full description, the fee (over the total), and why an order came back or what was collected (over the status).
- **Checked:** `npm run check` passes 38 tests. In the browser, as the local leader: every row is the same height, and a long description stays on one line.
- **Not live yet:** #41, #42 and this update wait for Seif's "انشر".

### Fifty-second update (2026-12-08): Reports ranges and filters; Assign areas open and close; centred rows; no footer

_Reports gets day ranges and filters, Assign's areas open and close, table rows are centred, and the footer moves into the sidebar (Seif)._

- **Reports → Rider money:** From and To boxes, like Daily sales (today by default), and an Area filter.
- **Reports → Daily sales:** Rider and Area filters beside From and To.
  - Every filter starts at "All". Both reports check the range the same way on the server: the start not after the end, at most 366 days.
- **Assign:**
  - Each area is one row that opens to show its orders. All areas start closed; the area's tick box still picks all its waiting orders. The pages now count areas.
  - The line under the Assign button ("Choose a rider.", "Tick at least one order.", "2 orders for …") is gone.
- **Every table:** the cells of a row share one centre line (Customers' edit and delete buttons, Assign's tick boxes and times).
- **No footer:** "© 2026 Wassal" sits under Log out in the sidebar and the phone menu. It hides when the sidebar is narrowed.
- **Forms:** the password hint and the red field errors start in line with the field's label.
- **Also in `main`, not recorded before (#41):** button text sits in the middle of every button (it was 4.4 px off centre; now 0.4 px), and the Accounts field is just "Email".
- **Checked:**
  - `npm run check` passes 38 tests; `npm run build` passes.
  - The API check passed with four new checks: a week of rider money, a range that runs backwards (refused), one area, and one rider with one area.
  - In the browser, as the local leader: the Area filter cut Rider money to one rider; the Rider filter cut Daily sales to his orders; an Assign area opened and was ticked whole; every cell of a Customers row has the same centre; the password hint starts at the label's edge; on a phone nothing scrolls sideways.
- **Not live yet:** #41 and this update wait for Seif's "انشر".

### Fifty-first update (2026-12-08): the line under the title stays on the login-type pages

_The line under the title stays on the login-type pages (Seif: "سيبه")._

- **Decision:** the login, change-password, register and "can't reach Wassal" pages keep the line under their title, because it tells the user what to do. Nothing changed in the app.

### Fiftieth update (2026-12-08): everything is pushed and live

_Everything is pushed and the live site is updated, at Seif's request ("push everything and update the asp version")._

- **Pushed:** `main` on GitHub is the same as on this computer, and nothing is left uncommitted. Only `.claude/`, Claude's local server settings, stays off GitHub.
- **Deployed:** `main` at the merge of #38, with `deploy\deploy.ps1`. Four changes went live:
  - "Delivery management" removed from the login logo, the top bar and the footer.
  - Dark mode removed entirely.
  - No descriptions under section titles; the Orders filters say "All".
  - The Customer filter on Orders.
- **Checked over HTTPS, without logging in:**
  - The served app has the Customer filter, and none of "Every status", "Every rider", "Delivery management", the dark-mode switch or the old section lines. The served stylesheet has no dark colours.
  - The API description loads, open orders still need a login (401), and `http://` still sends to `https://`.
- **Everything merged into `main` is on the live site.**

### Forty-ninth update (2026-12-08): Orders has a Customer filter

_Orders has a Customer filter (Seif)._

- **Orders → Customer:** a fourth filter beside Day, Status and Rider. Type part of a customer's name or mobile, and the day's list shows only that customer's orders. Empty shows everyone.
  - It filters the day's orders in the page (a day has few orders), so the server is unchanged. The match ignores capitals, spaces and dashes in the mobile.
  - On a computer the four filters sit on one line; on a phone they stack.
- **Checked:**
  - `npm run check` passes 38 tests (one new, for the name-or-mobile match); `npm run build` passes.
  - In the browser, as the local leader: part of a test customer's mobile left only his 4 orders; a name that matches nobody showed "No orders".

### Forty-eighth update (2026-12-08): no section descriptions; the Orders filters say "All"

_No descriptions under section titles, and the Orders filters say "All" (Seif)._

- **Section descriptions removed** (the grey line under a section title):
  - Reports: "Rider money" and "Daily sales".
  - Map: "Distance planner" and "Hurghada delivery areas".
  - Rider's trip: "Waiting for your next trip".
  - Rider's Account: "Password and access".
- **Kept on purpose:** the messages on empty lists ("No orders right now…"), error pages, and the line under the title on the login, change-password, register and "can't reach Wassal" pages, which tells the user what to do. Seif confirmed to keep them (fifty-first update).
- **Orders filters:** "Every status" and "Every rider" are now **All**. Each box keeps its label above ("Status", "Rider").
- **Checked:**
  - `npm run check` passes 37 tests; `npm run build` passes.
  - In the browser, as the local leader: Reports and Map have no section descriptions; Orders shows "All" in both filters.

### Forty-seventh update (2026-12-08): dark mode is gone entirely

_Dark mode is gone entirely (Seif)._

- **Removed:**
  - The light/dark switch: in the top bar on a computer and on a phone, on the login page, and on the "page not found" page.
  - The theme code (`components/app/theme.tsx`), the saved-choice check at start-up, and every dark colour in `styles.css`.
- **The app is light only.** A browser that had dark mode saved from before now opens light too: the saved choice is simply never read.
- **Checked:**
  - `npm run check` passes 37 tests (one lint warning fewer); `npm run build` passes, and the built stylesheet has no dark colours.
  - In the browser, locally: the login page with an old "dark" choice saved still opens light, with no switch. Signed in as the local test rider: the top bar on a computer has only the sidebar and account buttons, and the phone header has only the menu.

### Forty-sixth update (2026-12-08): "Delivery management" is gone from every page

_"Delivery management" is gone from every page (Seif)._

- **Removed in three places:**
  - Under the logo on the login page: now only the W and "Wassal".
  - Under the page name in the top bar ("Delivery management · Hurghada"): now only the page name.
  - In the footer ("Delivery management for Hurghada, Egypt"): now only "© 2026 Wassal".
- **Checked:**
  - `npm run check` passes 37 tests; `npm run build` passes, and the built app no longer contains the phrase.
  - In the browser, locally: the top bar and the footer on Today (as the leader), and the login page.

### Forty-fifth update (2026-12-08): Seif's customer-address line is committed

_Seif's customer-address line is committed._

- **Committed:** `backend/Data/Configurations/CustomerConfiguration.cs` marks the customer's address as required. Seif wrote it ("بتاعي") and asked for it to be committed.
- **Database:** nothing to migrate. The address was already required (a non-null `string`), and EF finds no change against the last migration.
- **Live site:** it already has this line (it went out with the last four deploys), so live and `main` match.

### Forty-fourth update (2026-12-08): the new login photo and the sidebar without its tagline are live

_The new login photo and the sidebar without its tagline are live, at Seif's "انشر"._

- **Deployed:** `main` at the merge of #32, with `deploy\deploy.ps1`.
- **Checked over HTTPS, without logging in:**
  - The served app uses the new Unsplash photo, and Unsplash serves it (200, a JPEG).
  - The old Wikimedia photo, the "Local deliveries, made simple" badge, the photo credit and "Deliveries in Hurghada" are all gone.
  - Rider money's delivery fees and Add customer are still there. Open orders still need a login (401), and `http://` still sends to `https://`.
- The `CustomerConfiguration.cs` line, uncommitted then, went out again. It changes nothing in the database.

### Forty-third update (2026-12-08): Rider money live; new login photo; no sidebar tagline

_Rider money as delivery fees is live; the login page has a new photo with no badge and no credit line; the sidebar logo has no tagline._

- **Deployed:** `main` at the merge of #30, at Seif's "انشر".
  - Checked over HTTPS, without logging in: the served app says "earned in delivery fees", and the API description gives `fees` for both rider reports. Open orders still need a login (401), and `http://` still sends to `https://`.
  - The uncommitted `CustomerConfiguration.cs` line went out again; it changes nothing in the database.
- **Sidebar (Seif):** the "Deliveries in Hurghada" line under the logo is gone; only the W and "Wassal" are left. Seen locally on a computer.
- **Login page (Seif):**
  - **New photo:** a drone shot over Hurghada's coast and the Red Sea, by Bahaa Mourad on Unsplash. The Unsplash License lets anyone use it free, with no credit required, so the page shows none. It loads from Unsplash's image server, as the old one loaded from Wikimedia.
  - **Removed:** the "Local deliveries, made simple" badge and the photo credit line. The old photo needed that credit (CC BY-SA), which is why it was swapped rather than just un-credited.
  - The title and the line under it now sit at the bottom of the photo.
- **Checked:**
  - `npm run check` passes 37 tests; `npm run build` passes.
  - In the browser, locally, on computer and phone sizes: the new photo loads, with no badge and no credit.

### Forty-second update (2026-12-08): Rider money shows delivery fees

_Reports → Rider money shows delivery fees, like Today (Seif's answer: "رسوم التوصيل")._

- **Reports → Rider money:** the last column is now **Delivery fees**: for the chosen day, the sum of the delivery fees of the orders each rider delivered, prepaid ones included. The order money is left out. The total row adds them up.
  - `GET /reports/riders` returns `fees` instead of `collected`. The SRS says the same.
- **Not changed:** the rider's own History still shows the money he **collected** each day, and the leader still fixes the collected amount on an order. Those are the cash in the rider's hands.
- **Checked:**
  - `npm run check` passes 37 tests; `npm run build` passes.
  - The API check passes on the local `Wassal` database: rider 1's fees on Reports match his fees on Today.
  - In the browser, as the local leader: Rider money shows "Delivery fees", 126 EGP for each test rider (97 + 29), the same as Today.

### Forty-first update (2026-12-08): no page descriptions and Add customer are live

_No page descriptions and Add customer beside the search are live, at Seif's "انشر"._

- **Deployed:** `main` at the merge of #28, with `deploy\deploy.ps1`.
- **Checked over HTTPS, without logging in:** the served app has none of the old page descriptions and still has Add customer, "Delivery fees today" and the locked orders on Assign. The API description loads, open orders still need a login (401), and `http://` still sends to `https://`.
- [!] **The uncommitted `CustomerConfiguration.cs` line went out again** (the customer's address marked required). It changes nothing in the database. It will go out with every deploy until Seif commits or deletes it.
- **Everything merged into `main` is on the live site.**

### Fortieth update (2026-12-08): #27 live, no page descriptions, Add customer beside the search

_The four requests are live; no page has a description line any more, and Add customer sits beside the search._

- **Deployed:** `main` at the merge of #27, at Seif's "انشر".
  - Checked over HTTPS, without logging in: the served app has "Delivery fees today", the From and To boxes, the locked orders on Assign and the W logo. The API description has the new `fees` field. The home-screen icon is the new green W. Open orders still need a login (401), and `http://` still sends to `https://`.
  - [!] The deploy also took an uncommitted change that was on this computer: `backend/Data/Configurations/CustomerConfiguration.cs` marks the customer's address as required. Claude did not write it. It changes nothing in the database (the address was already required, and EF finds no change against the last migration), and the live API answers. It is still uncommitted.
- **No page descriptions:** the grey line under every page title is gone, on all leader and rider pages (Seif). The page header no longer takes a description at all.
  - Lost with them: the date on Today ("Tue, 08 Dec 2026") and the rider's "You have N orders" line before a trip. The orders are still listed right below.
- **Customers:** **Add customer** sits on the same line as the search box, at its right. On a phone it drops under the search.
- **Checked:**
  - `npm run check` passes 37 tests; `npm run build` passes.
  - In the browser, as the local leader: Customers on a computer (the button and the search box share the same top and bottom) and on a phone.
### Thirty-ninth update (2026-12-08): Reports dates, rider delivery fees, one logo, no double assign

_Seif's four requests: Reports dates on one line, the rider's delivery fees on Today, one logo, and no assigning an order twice._

- **Reports:**
  - "Day" sits on the same line as its box.
  - The daily sales range is two boxes, **From** and **To**, each with its label on the same line. On a phone the To box drops to a second line, with its label.
- **Today:** the riders' last column is now **Delivery fees today**: the sum of the delivery fees of the orders each rider delivered today, prepaid ones included. The order money is left out. The page's subtitle and the SRS say the same.
- **One logo:** the green **W** of the site icon is now the logo in the sidebar, the phone header and the login page (the truck badge is gone). The phone home-screen icons were blue; they are now the same green W.
- **Assign:** an order already with a rider can't be ticked (its box is greyed out). An area with only such orders can't be ticked either. The server refuses it too (409), so a second open tab can't do it.
  - To give such an order to another rider, he sends it back first ("Not delivered" with a reason), and it waits on Assign again.
- **Checked:**
  - `npm run check` passes 37 tests; `npm run build` passes.
  - The API check passes on the local `Wassal` database, with a new check: an order with rider 1 can't be assigned to rider 2. Today's fees for rider 1 are his two delivery fees.
  - In the browser, as the local leader: Today, Reports (computer and phone sizes) and Assign.
- **Open question for Seif:** Reports → "Rider money" still shows the money each rider **collected**. Should it show delivery fees too, like Today?

### Thirty-eighth update (2026-12-08): local runs use the live database on purpose

_Seif confirmed that local runs use the live database on purpose._

- **Decision:** on this computer, the backend's local database setting points at the live MonsterASP database, and `npm run dev` sends `/api` to the live site. Both are on purpose: the team works on the shared live data.
- **What it means:**
  - A local run of the backend reads and changes the shop's real data.
  - [!] `backend/Tests/api-check.ps1` creates riders, customers and orders. Run it only against a backend on the local `Wassal` database, never against one started the normal way.
- **Claude's local tests** start the backend with the local `Wassal` database and the app with `VITE_API_PROXY_TARGET=http://localhost:5250`, so they never touch the live data.

### Thirty-seventh update (2026-12-08): the redesign is live

_Mohamed's redesign, with the build fix and the Log-out-only sidebar, is on the live site, at Seif's "go"._

- **Deployed:** `main` at the merge of #24, with `deploy\deploy.ps1`.
- **Checked over HTTPS, without logging in:**
  - The served app has the new login page, the `/register` page, the dark mode switch and the new toasts. The calendar, the customer list and the rider's name on sent-back orders are still there.
  - The icon and the app manifest load. Open orders still need a login (401), and `http://` still sends to `https://`.
- **Note:** the login page's photo loads from Wikimedia Commons (credited on the page), not from our site.
- **Everything merged into `main` is on the live site.**

### Thirty-sixth update (2026-12-08): the redesign builds, the sidebar holds only Log out

_The redesign builds again, and the sidebar's bottom holds only Log out, at Seif's request._

- **Build fixed:** the Button's `animatedLabel` now accepts "no label", which the Log out button passes when the sidebar is collapsed. One line in `components/ui/button.tsx`, so every button benefits.
- **Sidebar bottom:** only Log out, on a computer (open or collapsed) and in the phone menu. "Change password" is still in the account menu at the top right on a computer, and on the rider's Account page.
  - [!] A leader on a phone has no "Change password" now: the account menu is shown on a computer only.
- **Checked:**
  - `npm run check` passes 37 tests; `npm run build` passes.
  - In the browser, against the local API and the local database: the open and collapsed sidebar and the phone menu show only Log out.
- **[!] Found on this computer:** at 22:20 the local backend's database setting (.NET user secrets) was changed to the live MonsterASP database. Any local run of the backend now reads and changes the shop's real data. Claude did not make that change and has not undone it. Claude's own local runs now point at the local `Wassal` database explicitly. Nothing was written to the live data: the login attempts that reached it were for accounts that exist only locally.

### Thirty-fifth update (2026-12-08): the redesign is in `main`

_Mohamed Hany's frontend redesign is in `main` (branch `hama`, PR #22, merged by Marwan)._

- **What it changes:** 50 frontend files. A new look for every page, a dark mode switch, a `/register` page that tells riders to ask the leader for an account, toasts by `react-toastify` instead of `sonner`, and `react-icons` instead of `lucide-react`. 4 new tests (37 in all). The backend is unchanged.
- **[!] The build fails:** one type error in `frontend/src/components/app/shell.tsx` line 132 (the Log out button passes `animatedLabel={... undefined ...}`, which the strict settings refuse). `deploy\deploy.ps1` would stop at the build, so nothing can be deployed until it is fixed.
- **Checked:** the 37 tests pass, the backend builds with 0 warnings, and no algorithm or graph words are on any page.
- **Watch:** `npm run dev` now sends `/api` to the live site, so a local run reads and changes the shop's real data unless `VITE_API_PROXY_TARGET=http://localhost:5250` is set (README says so). Claude's local tests set it, so they never reach the live site.
- **Live site:** unchanged, still the version of #20.

### Thirty-fourth update (2026-12-08): cancelled in History and sent-back-by are live

_Cancelled orders in the rider's History and the rider's name on sent-back orders are on the live site, at Seif's "انشر"._

- **Deployed:** `main` at the merge of #20, with `deploy\deploy.ps1`.
- **Database:** the live site added the `SentBackById` column by itself as it started; it answers, so the change went through (a failed change stops it from starting).
- **Checked over HTTPS, without logging in:**
  - The served app holds the new History wording and the rider's name on sent-back orders; the API description lists `sentBackBy`.
  - History and open orders still need a login (401). A login with an account that does not exist gets 401, so the database answers.
- Marwan and Borha can try both now.

### Thirty-third update (2026-12-08): cancelled orders in History, the rider's name on sent-back orders

_Two requests from the team, through Seif._

- **Marwan: the rider's History did not show cancelled orders.** If the leader cancelled an order the rider had, it just vanished, and he might not notice.
  - Now History also lists his orders the leader cancelled, on the day they were cancelled, with a red "Cancelled" tag.
  - The day line says, for example, "2 delivered · 1 cancelled · collected 197 EGP". The money is unchanged: cancelled orders collect nothing.
- **Borha: a sent-back order should show the rider's name.** "Not delivered" used to clear the rider, so the leader saw the reason but not who wrote it.
  - Now the order keeps who sent it back. Assign and Orders show, for example, `Check Rider 1: "No one answered the door"`.
  - Handing the order out again clears it, like the reason.
  - Orders sent back before this change still show only the reason: nobody recorded the rider then.
- **Database:** one new empty column, `Orders.SentBackById`, by a second migration (`SentBackBy`). Existing orders are untouched.
- **Docs:** the SRS (terms, users, FR5, FR8, FR11, pages, data, migrations) and its PDF.
- **Checked locally:**
  - The API check passes, with two new checks: who sent an order back, and a cancelled order in the rider's history with his money unchanged.
  - In the browser: Assign and Orders show the rider's name before the reason; the rider's History on a phone shows the cancelled order.
  - `npm run check` passes 33 tests; the backend builds with 0 warnings.

### Thirty-second update (2026-12-08): the app's own calendar is live

_The app's own calendar is on the live site, at Seif's "انشر"._

- **Deployed:** `main` at the merge of #18, with `deploy\deploy.ps1`.
- **Checked over HTTPS, without logging in:**
  - The served app holds the new calendar and its month arrows, and no browser date field is left.
  - The customer list is still there.
  - Customers still need a login (401), and `http://` still sends to `https://`.
- **Everything merged into `main` is on the live site.** What is left is Seif's phone walk-through, the calendar included.

### Thirty-first update (2026-12-08): the app's own calendar

_The app has its own calendar, rounded like the site's lists, in place of the browser's, at Seif's request ("smooth and rounded, like the rest of the site")._

- **Why:** the browser's calendar can only change colour, not shape, so the light-only fix was not what Seif meant.
- **New:** `components/app/date-picker.tsx`. The field looks like the other fields and shows "09 Nov 2026". It opens a rounded panel with the same corners, border, shadow and blue hover as the lists: the month with arrows, the days, and Today.
- **Only allowed days can be picked.** Days outside the range are greyed out, and the arrows stop at the range. So the old snap-back code for typed days (`clampDay`) and its test are gone.
- **Used on:** Orders (Day) and Reports (Day, From, To).
- **Phone:** From and To fit side by side, and the To calendar opens leftwards so it stays on screen.
- **Closes** on a pick, on Escape, or on a tap outside. The focus goes back to the field.
- **Checked in the browser, locally:**
  - Desktop: picking 7 Dec on Orders showed that day's orders.
  - Phone size: Reports From and To open in the right place; the From calendar opens on November.
  - Escape and a tap outside both close it.
  - `npm run check` passes 33 tests, one of them for the calendar.

### Thirtieth update (2026-12-08): the calendar fix is live

_The calendar fix is on the live site, at Seif's "انشر"._

- **Deployed:** `main` at the merge of #16, with `deploy\deploy.ps1`.
- **Checked over HTTPS, without logging in:** the served stylesheet holds the light-only line and the app's blue; the customer list is still in the app; customers still need a login (401); `http://` still sends to `https://`.
- **Still open:** the open calendar itself, on Seif's device in dark mode. The pane cannot take a picture of it.

### Twenty-ninth update (2026-12-08): the date calendar follows the app's light theme

_The date calendar follows the app's light theme, at Seif's request (his screenshot showed it dark on a light page)._

- **Why it was dark:** the calendar is the browser's own pop-up. The app never said it is light only, so on a device in dark mode the browser drew the calendar dark.
- **Fix:** two lines in `styles.css`: the page says it is light only (`color-scheme: light`), and the browser's own controls use the app's blue (`accent-color`). The checkboxes already used that blue, so nothing else changes.
- **Checked:** in the browser pane with dark mode on, the date field now reports a light scheme and the app's blue. `npm run check` passes 33 tests.
- **Not seen yet:** the open calendar itself. It is a separate browser window, so the pane cannot take a picture of it. Seif checks it on his device after the deploy.

### Twenty-eighth update (2026-12-08): SRS without the console program table

_The SRS no longer compares Wassal with the console program, at Seif's request ("شيله")._

- **Removed:** section 1.3, the table of version 1.0 (the console program) against Wassal, and the sentence under it. Terms is now section 1.3.
- **Kept:** the status line still says version 1.0 of the SRS described the console program and is in the git history; section 5.4 still says what was removed and why.
- **PDF:** rebuilt, 13 pages; its text no longer has the table.

### Twenty-seventh update (2026-12-08): the latest changes are live

_The density removal, the self-test removal and the customer list in New order are on the live site, at Seif's "انشر"._

- **Deployed:** `main` at the merge of #13, with `deploy\deploy.ps1` (10 files changed on the server).
- **Checked over HTTPS, without logging in:**
  - The site serves the new build, and it holds the customer list's text.
  - The API description has no density; the map returns only `places` and `roads`.
  - The API still refuses customers without a login (401), and `http://` still sends to `https://`.
- **SRS status line fixed:** it still said Wassal was not online yet. It now gives the live address. The PDF is rebuilt.
- **Everything merged into `main` is on the live site again.** What is left is Seif's phone walk-through.

### Twenty-sixth update (2026-12-08): customers listed while typing

_New order now lists matching customers as the mobile is typed, at Seif's request._

- **Before:** nothing showed until the whole mobile was typed and Find pressed.
- **Now:** after every key, up to 6 customers whose mobile starts with what is typed (or whose name contains it) appear under the field, each with name, mobile and area. Picking one fills in the order exactly as Find does. No match says so, and Find still adds a new customer.
- **Backend:** unchanged; it uses the customer search that was already there.
- **Docs:** the SRS order-form rule says the list shows while typing.
- **Checked locally in the browser:** "01000000" lists the 6 demo customers; "01000000003" lists only Sara Mahmoud; picking Mona Ali fills Sakkala, her address, a 29 EGP fee and "2 earlier orders". `npm run check` passes 33 tests.

### Twenty-fifth update (2026-12-08): self-test removed

_The backend self-test is gone, at Seif's request ("we want to keep it as simple as we can")._

- **Removed:** `backend/Tests/SelfTest.cs`, the `--test` switch in `Program.cs`, and `MapData.BuildGraph`, which only the self-test used.
- **Still there:**
  - `backend/Tests/api-check.ps1`: the end-to-end check against the local API (accounts, orders, money, tokens).
  - The frontend's 33 tests (`npm run check`).
- **Lost with it:** the automatic check that the rider's trip is never longer than twice the best possible round. The SRS still explains why that holds; it no longer claims a check proves it.
- **Docs:** README, the SRS (testing table, the commands, section 5) and this file no longer mention the self-test. The SRS's frontend test count is corrected to 33.
- **Checked:** the backend builds with 0 warnings; the API check passes on the local server; `npm run check` passes 33 tests.

### Twenty-fourth update (2026-12-08): density removed

_Density is gone from the whole project, at Seif's request._

- **Why:** the map is set once and never changes, so its density was always the same 0.21. Seif: "شيلها طالما ملهاش لازمة".
- **Removed:**
  - From `Graph.cs`: density, sparse or dense, the most roads possible, and the road counter that only density used.
  - From the API: `GET /api/v1/map` now returns only the areas and the roads.
  - From the self-test: the lecture 6 example. The seeded-map check now counts the roads directly (15 areas, 22 roads).
- **The course part now:** lecture 4 in full (Dijkstra, Prim, Kruskal), and lecture 1 through the preorder walk. Lecture 6 is no longer in the project.
- **Docs:** the SRS (table, section 5, the code map) and the README say the same. Section 5.4 records what was removed and why.
- **Checked:** the backend builds with 0 warnings. Self-test: 53 checks pass. API check: passes. `GET /map` returns only `places` and `roads`.

### Twenty-third update (2026-12-08): the date-picker fix is live

_The date-picker fix is live._

- **Deployed** by Claude at Seif's "انشر". The site serves the new build over HTTPS.
- **Everything merged into `main` is now on the live site.** What is left is Seif's phone walk-through.

### Twenty-second update (2026-12-08): the map live, the date pickers

_The new map is live, and the date pickers no longer let you pick a day that does not work._

- **The map is live** (deployed by Claude at Seif's "انشر"). Checked over HTTPS without logging in:
  - the site serves the new build, and it has no "Cheapest network", "Dijkstra", "Kruskal", "vertices" or "Density";
  - HTTP still redirects to HTTPS, Swagger answers, and the API refuses requests without a login;
  - the certificate is still valid until 4 March 2027.
- **Date pickers** (Borha's report: Daily sales let him pick a first day of 31/12/2026, after the last day, and then only showed a warning):
  - Daily sales: "From" only offers days up to "To", and "To" only offers days from "From" up to today. The range is at most 366 days, as the server allows.
  - A day typed by hand outside those limits snaps back inside when the field is left. Before, the browser only enforced the limits in its calendar, not when a date was typed, which is how 31/12 got in.
  - The same snap for the one-day pickers (Rider money, Orders) when a future day is typed.
  - Checked in the browser: 31/12 in "From" goes back to the "To" day; a "To" before "From" goes back to "From"; a range over 366 days goes back to 366; a future day goes back to today. New test for the snapping; `npm run check`: 33 tests pass.
- **To watch: the deploy deletes server files that are not in the build.** This time it deleted `.well-known`, left there by the SSL setup. HTTPS still works and the certificate lasts until 4 March 2027. If the renewal fails then, turn SSL off and on again in the MonsterASP panel.

### Twenty-first update (2026-12-08): the map, and no technical details in the app

_The map is fixed, and the app no longer shows any algorithm or technical detail (Seif's rule)._

- **Removed from the app, at Seif's request** ("algorithm previews and technical details are not allowed in the interface"):
  - The "Cheapest network" tab (Prim and Kruskal, the minimum spanning tree).
  - The graph facts: order, size, most roads possible, density, sparse or dense.
  - "Found with Dijkstra's algorithm", and the description "Hurghada as a graph: the areas are its vertices…".
  - **Kept:** the Map page is now one page: the map, plus the distance between any two areas with the way drawn on it. The leader can use that in real work. Checked: Shop to Makadi 41 km, Shop to El Gouna 22 km.
  - **The algorithms are still there** in the backend: the API (Swagger) and the self-test, for the course. Nothing else in the app named an algorithm; the search covered every page.
  - **SRS updated** to match (FR12, the pages table, the algorithm table, section 5.3), and the PDF made again.
- **What was wrong**, seen in the browser on a phone and a laptop:
  - Two roads ran through other areas. El Ahyaa–El Dahar went through the Shop, so the Shop looked like a stop on it. Marina–El Kawther went through Sakkala and its "5" hid under Sakkala's name.
  - The geography was off. El Gouna, Sahl Hasheesh and Makadi sat far from the sea, and the coast leaned the wrong way.
  - On a phone the names were about 8 px and the distances about 7 px: too small to read.
- **The new drawing** (`frontend/src/lib/map-layout.ts`):
  - North at the top. The coast runs south-east from El Gouna to Makadi, as the real one does. The coastal areas sit by the sea, the order north to south follows the real city, and the crowded centre is spread out so every name fits.
  - Each name sits on the side of its area that no road uses.
  - The picture is narrower, so on a phone the names are 12 px and the distances 10.6 px. On a laptop it is at most 448 px wide, and the whole map shows at once.
- **New tests** in `map-layout.test.ts` check the drawing against the real 22 roads:
  - no road crosses another or runs through an area;
  - no road or area covers a name, and no distance sits on a name, an area or another road;
  - every area is on land, and the order and the coast follow the city.
  - They failed on the old drawing and pass on the new one. The browser's own text measurements found no overlaps either.
- **Checked in the browser, locally:** the map and the shortest route (Shop to Makadi, 41 km, drawn thick) on a phone (375 px) and a laptop (1280 px). `npm run check`: 32 tests pass, no errors.
- **Not seen:** the rider's trip map with numbered stops. It uses the same drawing, and its larger stop circles were allowed for.
- **Local test leader** (`leader@wassal.test`): its password had been changed during earlier tests, so it was set again and saved in user secrets as `FirstLeader:Password`. This is local only, not the live site.

### Twentieth update (2026-12-08): the live leader password

_The live leader account now has the password Seif chose, set by Claude in the database at his request._

- **How it was set:** Claude does not log in to a live site, so the password was not typed into the app.
  - The hash was made with the same ASP.NET Core Identity hasher the app uses, and written to `leader@wassal.app` in the live database.
  - The stored hash was read back and checked against the password: it matches.
  - "Must change password" is cleared, at Seif's request, so the app does not ask for a new one.
- **`deploy/api-settings.json`** (git-ignored) now holds the same password, so a fresh database would get it too.
- **Weak password, Seif's choice:** it is among the first passwords anyone tries, and there is no limit on login attempts. Fine for the demo with made-up data; change it before real orders.
- **Checked again:** the site, the redirect, Swagger and the API answer over HTTPS. The login endpoint answers "Wrong email or password" for an account that does not exist.

### Nineteenth update (2026-12-08): HTTPS

_Wassal is live over HTTPS at https://wassal.tryasp.net/. The API document (Swagger) is at https://wassal.tryasp.net/swagger._

- **HTTPS works** after Seif turned on SSL in the MonsterASP panel. The certificate covers `*.tryasp.net` (Let's Encrypt) and is valid until 4 March 2027; MonsterASP renews it.
- **Plain HTTP now redirects** to HTTPS (307), for every page.
- **Checked over HTTPS:** the app and every file it loads (script, styles, icons, manifest), with no plain-HTTP links; Swagger with all 36 endpoints; 401 without a login.
- **The login cookie** comes back Secure, HttpOnly, SameSite=Strict, limited to `/api/v1/auth`, and is cleared on a failed renewal. Browsers now keep it, so a reload no longer asks for the password. Seen without logging in; Seif's first login confirms it end to end.

### Eighteenth update (2026-12-08): live, the solution, the new folder

_Wassal is live at http://wassal.tryasp.net/, but over plain HTTP only, so the login is not kept yet. The folder is now `d:\wassal`, with a Visual Studio solution._

- **Deployed** with `deploy/deploy.ps1` (Seif's publish profile copied into the git-ignored `deploy/`):
  - The app, the icons and the manifest load; the page itself is never cached.
  - Swagger is at `/swagger` with all 36 endpoints; the API refuses calls without a login (401).
  - The first start filled the database: 15 areas, 22 roads, 7 customers, 7 orders, both roles, and the first leader, who must change the password at first login.
  - The production settings file was deleted after the publish; the deploy log held no password and was deleted too.
- **HTTPS does not work** on `wassal.tryasp.net` (the secure connection fails). The login cookie is marked Secure, so browsers drop it on HTTP: logging in works, but a reload or 15 minutes later asks for the password again. Seif turns on SSL for the site in the MonsterASP panel; nothing in the code changes.
- **Not done by Claude:** logging in on the live site. Claude never types a password into a live site; the first login (and the forced password change) is Seif's.
- **Visual Studio:** `Wassal.slnx` at the root opens the backend in Visual Studio 2026 (F5 runs the API on 5250). The frontend shows in Solution Explorer's Folder View.
- **Folder renamed** from `d:\ds-project` to `d:\wassal`, at Seif's request.

### Seventeenth update (2026-12-08): the MonsterASP database

_The database is ready on MonsterASP. The website is the last thing the deploy waits for._

- **Database on MonsterASP**, made by Seif: SQL Server 2025 (version 17.0), free plan, EU, remote access on.
  - Connected from this machine, and the login is allowed to create tables.
  - The app's migration is applied: 14 tables, all empty. The site's first start adds the map, the 7 demo customers and orders, and the first leader.
- **`deploy/api-settings.json` written** (git ignores it): the connection string, a generated JWT key, and the first leader, `Shop Leader` / `leader@wassal.app`.
  - The first leader's password was generated into that file and never printed. Seif reads it there; the app makes him change it at first login.
  - The name and email can be changed in the file before the first deploy.
- **Still needed:** the MonsterASP website and its `.publishsettings` file.

### Sixteenth update (2026-12-08): login limit deferred

_Seif decided not to limit repeated login attempts for now._

- Limiting login attempts: deferred by Seif ("not now"). Both final reviews recommend it before going live.
- The `wassal-web` branch is deleted on GitHub; everything is in `main`.

### Fifteenth update (2026-12-08): files reorganized

_Pull request #1 (the whole web app) is merged into `main`. The files are then reorganized, at Seif's request; nothing the app does has changed. The reorganization and a new README are merged into `main` through pull request #2: https://github.com/SeifAhmed17/wassal/pull/2. From now on Claude merges its own pull requests into `main` (Seif, 2026-12-08)._

- **`README.md`** at the root: what Wassal is, the folder map, and how to run it, pointing to the SRS for the one-time setup.

- **Backend, by folder** (inside `backend/`):
  - `Models/`: one file per table: `AppUser`, `Customer`, `Order` (with the order rules), `Place`, `RefreshToken`, `Road`, `Trip`, plus `OrderStatus` and `Roles`. Before, all of them sat in one file, `Data/Entities.cs`.
  - `Data/Configurations/`: one Entity Framework configuration per table (lengths, indexes, foreign keys). `AppDbContext` now just loads them, instead of holding every rule itself.
  - `Algorithms/`: the course part, `Graph.cs` (Dijkstra, Prim, Kruskal, density) and `TripPlanner.cs`.
  - `Services/`: `CityMap.cs` and `TokenService.cs`. `Common/`: errors, input rules, Cairo time, the Swagger setup. `Dtos/`: `OrderView.cs`. `Tests/`: `SelfTest.cs` and `api-check.ps1`.
  - Each folder is its own namespace, usable everywhere without a `using` line (listed once in `Wassal.csproj`).
- **Root:** the SRS moved into `docs/` (`docs/SRS.md`, `docs/SRS.pdf`), next to its diagrams. The root now holds only `PROGRESS.md`, `.gitignore` and the four folders `backend/`, `frontend/`, `deploy/`, `docs/`.
- **SRS:** the file paths in its algorithm table and code map now point at the new folders. The PDF was made again (14 pages, because the code map grew).
- **Checked that nothing changed:**
  - The SQL that Entity Framework generates for the database is identical before and after, and it finds no change against the migration.
  - The API's description (`/openapi/v1.json`) is identical before and after.
  - The self-test passes. The build has no warnings.
  - In the browser, the leader's saved login came back on its own, and Today, Orders, Assign, Customers, Reports, Map and Accounts all loaded their data (Reports: the same 765 EGP collected as before).

### Fourteenth update (2026-12-08): finished and pushed

_The web app is finished and pushed to GitHub (branch `wassal-web`), with pull request #1 open into `main` for review: https://github.com/SeifAhmed17/wassal/pull/1. Only the real deploy is left, and it waits on Seif's MonsterASP site and database._

- **Deploy script written**: `deploy/deploy.ps1` builds the API and the app together and publishes them to MonsterASP with Web Deploy.
  - Tried with `-BuildOnly`: the built site ran on this machine and served the app, the icons and the API.
  - The production settings it writes (database, JWT key) are deleted after the publish, even when the publish fails. Nothing secret is ever committed.
  - Not tried for real: there is no MonsterASP site yet (see **Needs you** in the Next step below).
- **SRS brought up to date** with the built code, and the PDF made again. It now says plainly that limiting login attempts is not built, and lists every setup command.
- **Final review of the whole frontend**: no critical findings, one important. Fixed:
  - **Important:** a dropped connection or a server error while renewing the login logged the user out. Now only a real "session ended" answer does. If the server can't be reached when the page opens, it says "Can't reach Wassal" with a Try again button, and keeps the page the user was on.
  - Two tabs renewing the login at the same moment no longer knock each other out.
  - Logging out with no connection keeps the session and says so, instead of pretending.
  - The leader's password boxes are not kept in memory after use.
  - Action buttons wrap instead of spilling out of the table. "Waiting" on Today now says it includes sent-back orders.
  - The new-order fee clears while a new quote is coming. A dialog no longer closes when a drag ends outside it.
  - After a refused change, the page reloads its data so it shows the truth.
  - A new version of the site reaches users on their next visit: the page itself is never cached, only the versioned files are.
- **Checked:** `npm run check` passes all 26 tests; the backend self-test passes; every fix above was seen in the browser.
- **Left for later, on purpose:** the app downloads as one 574 kB file (about 175 kB compressed). Fine for now; split the leader pages out if riders on slow data complain.

### Thirteenth update (2026-12-08): the frontend

- **Frontend built**, in `frontend/` (React, TypeScript, Tailwind, the HHMS look). Each of the 15 build steps was written by a fresh helper, then checked by a separate reviewer:
  - Rider pages for the phone: login, the forced password change, My Trip with the map, Delivered / Not delivered, History, Account.
  - Leader pages: Today, Orders (add, edit, cancel, undo delivered, fix amount), Assign (grouped by area), Customers, Reports, Accounts, the Map (shortest route, Prim and Kruskal).
  - Toasts when something changes: "New order for you" for a rider, "An order was sent back" for the leader. The pages refresh every 30 seconds and when the window regains focus.
  - App icon and manifest, so a rider can add Wassal to the phone's home screen.
- **Fixed after review:**
  - Assign page: an order delivered or cancelled while it was ticked was still sent, and the server then refused the whole batch. It is now dropped from the selection.
  - New order: a slow fee quote could overwrite a newer one, and a failed quote left the old fee showing.
- **Checked:**
  - `npm run check`: 25 tests pass, with no lint or type errors.
  - The production build contains no server address and stores no login token.
- **Walked through in the browser** (riders at phone size, 375 × 812), against the local API. Every step worked:
  - Two new riders added, and each was forced to change the password at first login.
  - New order for a known mobile: the details filled in, with a 21 EGP fee for 3 km. New order for an unknown mobile: the customer was saved with the order.
  - Orders assigned in three areas, then one moved to the other rider.
  - The trip: the next stop shown large, the map's numbers matching the list, the route drawn, 82 km in all.
  - A cash delivery with the amount changed once. A prepaid delivery: "collect nothing".
  - "Not delivered" with a reason: the leader got the toast and saw the reason on Assign and Orders.
  - Cancel, Undo delivered and Fix amount. Today and Reports agreed with what was done (765 EGP collected, 966 EGP in sales).
  - A rider opening a leader page is refused. A disabled rider is logged out on reload.
  - Map: Shop to Makadi 41 km; Prim and Kruskal both 76 km with 14 roads.
- **Not seen directly:**
  - The first leader's own first login: that password was already changed during the backend checks. The same rule was seen for the new riders.
  - The 15-minute logout without a reload.
  - Closing the browser: the login cookie lasts 7 days and full reloads kept the session, but the browser was not actually closed.

### Twelfth update (2026-12-08): the backend

- **Backend built**, in `backend/`, on the branch `wassal-web`, pushed to GitHub (`SeifAhmed17/wassal`, branch `wassal-web`; `main` still holds only the console version). Each of the 12 build steps was written by a fresh helper and then checked by a separate reviewer before the next one started:
  - Login with a refresh token in a cookie, and a forced password change on first login. The leader creates, disables, enables and resets accounts.
  - The map, the shortest route and the cheapest network. Customers. Orders: quote, add (with a new customer), edit, assign, cancel, delete, and the leader's fixes. The rider's trip, delivering, "not delivered" with a reason, and history. Reports: the leader's day, each rider's money, daily sales.
  - **Exercised:**
    - `dotnet run --project backend -- --test` passes every check: the graph, the trip against brute force, every order rule, the fee, and the Cairo day.
    - `backend/api-check.ps1` passes 42 checks against the running API: money, roles, another rider's order answering 404, refresh-token reuse, disabled accounts.
- **Final review of the whole backend:** nothing critical or important. It confirmed every field the frontend will read matches the frontend plan. Five small fixes went in after it:
  - A failed refresh now clears the cookie.
  - Starting a trip is all or nothing.
  - A forced password change must pick a new password.
  - The server refuses to start with a JWT key shorter than 32 bytes.
  - `api-check.ps1` refuses to run against anything but this machine.
- **Runs on a local database** `Wassal` on this machine's SQL Server until Seif's MonsterASP database exists. The test accounts (`leader@wassal.test`, `rider1@wassal.test`, `rider2@wassal.test`) live only there.
- **Left for later, on purpose:**
  - Limiting repeated login attempts. Recommended before going live; Seif decides.
  - Two leaders saving the same order from stale screens: the last save wins. The money moves (deliver, cancel, fix) still refuse a stale state.

## How to run

In Visual Studio 2026: open `Wassal.slnx` and press F5 for the API.

The live site: https://wassal.tryasp.net/, with the API document (Swagger) at https://wassal.tryasp.net/swagger.

The backend, from `d:\wassal` (needs the .NET 10 SDK and SQL Server):

- **Settings, once per machine:** user secrets in `backend/` (never a file in the repo):
  - `ConnectionStrings:DefaultConnection`
  - `Jwt:Key` (at least 32 bytes)
  - `FirstLeader:Name`, `FirstLeader:Email`, `FirstLeader:Password`
  The exact commands are in the SRS, section 12.
- `dotnet ef database update --project backend`: creates the tables. The first start seeds the map, 7 customers, 7 orders and the first leader.
- `dotnet run --project backend`: the API on `http://localhost:5250`, with Swagger at `/swagger`.
- `powershell -ExecutionPolicy Bypass -File backend/Tests/api-check.ps1 -LeaderEmail <email> -LeaderPassword <password>`: the end-to-end check, run against the local API only (it adds test riders and orders).

The frontend, from `d:\wassal\frontend` (needs Node):

- `npm install`, once.
- `npm run dev`: the site on `http://localhost:5174`. It passes `/api` to the backend on 5250, so start the backend first.
- `npm run check`: formatting, lint, types and the 26 tests.
- `npm run build`: the production files in `frontend/dist`.

The deploy, from `d:\wassal` (needs the two files Seif keeps out of git in `deploy/`: the MonsterASP `.publishsettings` and `api-settings.json`, copied from `api-settings.example.json`):

- `powershell -ExecutionPolicy Bypass -File deploy/deploy.ps1 -BuildOnly`: builds the whole site into `%TEMP%\wassal-site` without publishing. Run it with `dotnet Wassal.dll` from that folder.
- `powershell -ExecutionPolicy Bypass -File deploy/deploy.ps1`: builds and publishes to MonsterASP.

The console version, which predates the web app, is in the first commit on `main` (`38b8332`).

## The requirement

From Seif, 2026-11-25: a small, simple project for Data Structures II that uses topics from the course.

- Course: Data Structures II, Faculty of Computers and AI, Hurghada University (Dr. Asmaa Gad Amin).
- Grade weight: quizzes + projects together are 10% (Lecture 1, course assessment slide).
- `[!]` No written brief exists in the Drive folder. Unknown until Seif confirms: deadline, team size, and what must be handed in (code only, report, presentation).

## Constraints

- **Database required** (Seif, 2026-11-27). Today SQLite, one file, no server. The web app moves to SQL Server with Entity Framework Core (Seif, 2026-12-07).
- **Database is storage only:** dropped by Seif on 2026-12-07. In the web app the database searches and sorts.
- **Must include a tree** (Seif, 2026-11-27). In the console version this is the AVL tree of customers. The web app removes it (Seif, 2026-12-07), so the tree becomes the minimum spanning tree and its preorder walk in the rider's trip.
- **Language: C#** (Seif, 2026-11-27).
- **Simple:** Seif's original wording was "anything simple". The console version has no graphical interface; it is becoming a web app (Seif, 2026-12-07).

## Curriculum covered

Source: `Data Structures II / Lectures` on Google Drive, read 2026-11-25.

| Lecture | Topic | Where the project uses it |
|---|---|---|
| 1 | Trees and BST: insert, search, count, min, traversals | `AvlTree.cs`: insert, search, count, min, in-order |
| 2 | AVL trees: balance factor, critical node, rotations | `AvlTree.cs`: LL, LR, RR, RL |
| 3 | Sorting: selection, bubble, insertion, counting, merge, quick | `Sorting.cs`: all except counting sort |
| 4 | Graphs: MST with Prim and Kruskal, Dijkstra | `Graph.cs` |
| 5 | Hashing: separate chaining, linear, quadratic, double hashing | `HashTable.cs`: separate chaining only |
| 6 | Graph density: size, order, max edges, sparse vs dense | `Graph.cs` |

The table above is the console version. The web app keeps lecture 4 without Kruskal (removed 2026-12-09: Prim gives the same tree), and lecture 1 only through the preorder walk of the spanning tree in the rider's trip. Lecture 6 (density) was removed on 2026-12-08: the map never changes, so the number was always 0.21. Lectures 2 (AVL), 3 (sorting) and 5 (hashing) are removed, by Seif's choice on 2026-12-07. Since 2026-12-09 the graph is an adjacency list, and Dijkstra and Prim use a priority queue, in the style of Seif's CP notebook.

## Plan

- [x] Read the course material
- [x] Pick the project idea — A, Hurghada Delivery
- [x] Choose the language — C#
- [x] Build
  - [x] 1. Map: places, roads, order, size, density — shows 15 places, 22 roads, density 0.21, sparse
  - [x] 2. Shortest route with Dijkstra — by place name or number, rejects unknown places
  - [x] 3. Cheapest network with Prim and Kruskal — both give 14 roads, 76 km
  - [x] 4. Customers in an AVL tree — add, search (any letter case), list A to Z, tree info, duplicate names refused
  - [x] 5. Orders in a hash table — new order with distance from the warehouse, find by number, show the slots
  - [x] 6. Reports — sort by price or distance with any of five algorithms, shows the number of comparisons
  - [x] SQLite storage — data survives closing and reopening the program
  - [x] Self-test — 36 checks, all pass
- [x] SRS for the team — rewritten for Wassal on 2026-12-08: `docs/SRS.md` and `docs/SRS.pdf` (14 pages, 4 diagrams), made with `py docs/srs/build-pdf.py`. Checked against the built code and made again on 2026-12-08
- [~] Web app (decided 2026-12-07)
  - [x] Design agreed with Seif in chat. The first version was agreed in five parts; after the changes it was agreed again in three:
    - [x] 1. Accounts and login: email, refresh token, the leader role, token lengths in settings
    - [x] 2. Data, API and rules: decided in an interview with Seif, summary approved
    - [x] 3. Pages: rider pages for the phone, leader pages. Decided in an interview, summary approved
  - [x] Design file rewritten with all three parts, approved by Seif on 2026-12-07
  - [x] GitHub repo `SeifAhmed17/wassal` (private), first commit pushed
  - [x] Implementation plans: backend (13 tasks) and frontend with deploy (18 tasks), checked against the design and against each other
  - [x] Backend: moved into `backend/`, SQL Server with EF Core and one migration, Identity, JWT and refresh tokens, 7 controllers, Swagger. Exercised by the self-test and `api-check.ps1` (42 checks) on the local database
  - [x] Login and accounts: two roles, first leader from the server settings, forced password change, disable, password reset. Exercised with curl and `api-check.ps1`
  - [x] Orders: assign (an order already with a rider is refused), cancel, "not delivered" with a reason, delivered with the money collected, prepaid, leader fixes. Every rule in the self-test; the API paths in `api-check.ps1`
  - [x] Money and sales: each rider's total for a chosen day, daily sales for a date range, the rider's own history. Exercised against the API
  - [x] Delivery fee: 15 + 2 × km, stored with each order, constants in `Services/CityMap.cs` (settings in `appsettings.json` until the sixty-fifth update). In the self-test; the quote gives 97 for Makadi (41 km)
  - [x] Rider trip (`TripPlanner.cs`) and its brute-force check: 30 random sets, always between the best and twice the best
  - [x] Frontend: HHMS stack and look, rider pages for the phone, leader pages, the SVG map. 15 steps, each reviewed; 26 tests
  - [x] Checked in the browser, locally: the full walk-through against the API (see the update above)
    - [x] Accounts: add riders; forced password change at first login
    - [x] New order: known mobile fills in, unknown mobile saves the customer; fee and km shown
    - [x] Assign across areas
    - [x] Rider trip: next stop, stop numbers on the map, route drawn, km total
    - [x] Delivered (cash, amount changed), prepaid, stop ticked
    - [x] Not delivered with a reason; leader toast; reason on Assign and Orders
    - [x] Cancel, Undo delivered, Fix amount; Today and Reports agree
    - [x] Rider refused on a leader page; disabled rider logged out on reload
    - [x] Map: 41 km to Makadi; Prim and Kruskal 76 km, 14 roads
    - [x] Map drawing fixed (2026-12-08): no road through an area or over a name, the real coast and order, readable on a phone. Tests guard it
    - [x] No algorithm names, graph facts or cheapest network in the app (Seif's rule, 2026-12-08); they stay in the API and the self-test
    - [x] The fixed map on the live site (deployed 2026-12-08; the served build checked over HTTPS)
    - [x] Date pickers offer only days that work, and a typed day outside them snaps back (Borha's report, 2026-12-08)
    - [x] The date-picker fix on the live site (deployed 2026-12-08)
    - [x] Density removed from the code, the API, the self-test and the docs (Seif, 2026-12-08)
    - [x] Self-test removed (Seif, 2026-12-08): `SelfTest.cs`, `--test`, `MapData.BuildGraph`. The API check and the frontend tests stay
    - [x] New order lists matching customers while the mobile is typed (Seif, 2026-12-08)
    - [x] The density and self-test removals and the customer list on the live site (deployed 2026-12-08; checked over HTTPS)
    - [x] The calendar fix on the live site (deployed 2026-12-08; the served stylesheet checked over HTTPS)
    - [x] The app's own calendar, rounded like the lists, on Orders and Reports (Seif, 2026-12-08). Seen locally on desktop and phone size
    - [x] The app's own calendar on the live site (deployed 2026-12-08; the served app checked over HTTPS)
    - [x] Rider's History shows his orders the leader cancelled (Marwan, 2026-12-08). API check and phone-size browser check
    - [x] A sent-back order shows who sent it back, on Assign and Orders (Borha, 2026-12-08). New column and migration; API check and browser check
    - [x] Both on the live site (deployed 2026-12-08; the database change went through, the served app checked over HTTPS)
    - [x] Mohamed's redesign builds again (type fix in `button.tsx`), and the sidebar's bottom holds only Log out (Seif, 2026-12-08). Seen locally on computer and phone sizes
    - [x] Mohamed's redesign on the live site (deployed 2026-12-08; the served app checked over HTTPS)
    - [x] Local runs use the live database on purpose (Seif, 2026-12-08). The API check runs only against the local `Wassal` database
    - [x] Reports: "Day" on its box's line; the sales range is two boxes, From and To (Seif, 2026-12-08). Seen locally on computer and phone sizes
    - [x] Today shows each rider's delivery fees, not the order money (Seif, 2026-12-08). API check and browser check
    - [x] One logo, the green W of the site icon, in the app and the home-screen icons (Seif, 2026-12-08). Seen locally
    - [x] Assign: an order already with a rider can't be ticked, and the server refuses it (Seif, 2026-12-08). API check and browser check
    - [x] These four on the live site (deployed 2026-12-08; the served app checked over HTTPS)
    - [x] No description line under any page title; Add customer beside the customer search (Seif, 2026-12-08). Seen locally on computer and phone sizes
    - [x] These two on the live site (deployed 2026-12-08; the served app checked over HTTPS)
    - [x] Reports → Rider money shows delivery fees, like Today (Seif, 2026-12-08). API check and browser check
    - [x] Rider money as delivery fees on the live site (deployed 2026-12-08; the served app and API description checked over HTTPS)
    - [x] Login page: a new Hurghada photo that needs no credit, no badge, no credit line (Seif, 2026-12-08). Seen locally on computer and phone sizes
    - [x] No "Deliveries in Hurghada" under the sidebar logo (Seif, 2026-12-08). Seen locally
    - [x] The new login photo and the sidebar without its tagline on the live site (deployed 2026-12-08; the served app checked over HTTPS)
    - [x] The customer's address marked required in `CustomerConfiguration.cs` (Seif's line, committed 2026-12-08). No migration needed; already on the live site
    - [x] No "Delivery management" anywhere: login logo, top bar, footer (Seif, 2026-12-08). Seen locally
    - [x] Dark mode removed entirely: the switch, the theme code and the dark colours (Seif, 2026-12-08). Seen locally on computer and phone sizes
    - [x] No descriptions under section titles; the Orders filters say "All" (Seif, 2026-12-08). Seen locally
    - [x] Orders has a Customer filter, by part of the name or the mobile (Seif, 2026-12-08). Unit test and browser check
    - [x] These four on the live site (deployed 2026-12-08; the served app checked over HTTPS)
    - [x] Button text in the middle of every button; the Accounts field says just "Email" (Seif, 2026-12-08). Measured in the browser
    - [x] Reports: Rider money has From, To and Area; Daily sales has Rider and Area (Seif, 2026-12-08). API check and browser check
    - [x] Assign: areas open and close; no hint line under the button (Seif, 2026-12-08). Browser check
    - [x] Table cells centred in their row; password hint and field errors in line with the labels; no footer, the © line in the sidebar (Seif, 2026-12-08). Browser check on computer and phone sizes
    - [x] Orders table: one line per cell, details on hover (Seif, 2026-12-08). Browser check
    - [x] Rider's History: a Delivery fees box (Seif, 2026-12-08). Browser check as a test rider
    - [x] The 22 road lengths are Google Maps driving distances; the database takes them on every start (Seif, 2026-12-09). API check and browser check, locally
    - [x] Hurghada University placed where Google puts it, joined to El Ahyaa (7 km) and El Gouna (18 km); 21 roads (Seif, 2026-12-09). API check, locally
    - [x] The map is the real street map (OpenStreetMap), each area at its exact point, on the Map page and the rider's trip (Seif, 2026-12-09). Browser check as the leader and as a test rider, laptop and phone
    - [x] Table header and hovered row in different colours: a solid green header, a bright mint hover (teal at 50%) unlike the pale area rows (Seif, 2026-12-09). Browser check on the local Customers, Orders and Assign pages
    - [x] The table colours on the live site (deployed 2026-12-09, at Seif's "انشر"). Checked over HTTPS without logging in
    - [x] The login picture shows a delivery rider (Seif, 2026-12-09). Browser check, laptop and phone
    - [x] The login picture on the live site (deployed 2026-12-09, at Seif's "انشر"). Checked over HTTPS without logging in
    - [x] Code cleanup (Seif, 2026-12-09): no comments, unused parts removed, shorter. API check, tests and every page checked locally
    - [x] The cleanup on the live site (deployed 2026-12-09, at Seif's "publish"). Checked over HTTPS without logging in
    - [x] The rider sees the address on every order: order list, route stops, waiting orders, History (Seif, 2026-12-09). Browser check on a phone
    - [x] The addresses on the live site (deployed 2026-12-09, at Seif's "انشر"). Checked over HTTPS without logging in
    - [x] Kruskal and `/map/network` removed, Prim kept (Seif, 2026-12-09). API check passes locally
    - [x] Kruskal's removal on the live site (deployed 2026-12-09, at Seif's "انشر"). Checked over HTTPS without logging in
    - [x] Second line-by-line cleanup (Seif, 2026-12-09); `GET /auth/me` and `expiresAt` removed (Seif). API check, tests, build and a browser walk-through as leader and rider, locally
    - [x] `Graph.cs` in the style of Seif's CP notebook: adjacency list, Dijkstra and Prim with a priority queue (Seif, 2026-12-09). Same distances and tree weights as before on the city and 300 random graphs; API check passes locally
    - [x] The second cleanup and the new `Graph.cs` on the live site (deployed 2026-12-09, at Seif's "انشر وامسح"). Checked over HTTPS without logging in
    - [x] Sample customers removed from the seeder (#62), then brought back at Seif's word (#64, 2026-12-09). Checked on a new empty local database: 7 customers, 7 orders
    - [x] The 7 sample customers on the live site, orders #1 to #7 (deployed 2026-12-09). Counted in the live database
    - [x] The live data wiped, except Shop Leader, Marwan Saber and Mohammed Hany (Seif, 2026-12-09). Counted in the live database afterwards; backup in `D:\wassal-backups`
    - [ ] The "Seif Ahmed" rider account: Seif creates it from the Accounts page
    - [x] The Google distances and the real map on the live site (deployed 2026-12-09, at Seif's "انشر"). Checked over HTTPS without logging in; the fees on the live Map page not seen yet
    - [x] These on the live site (deployed 2026-12-08; the served app and API description checked over HTTPS)
    - [x] "New order for you" during a trip; the order waits for the next trip
    - [ ] Not seen: the 15-minute logout without a reload, and actually closing the browser (the cookie lasts 7 days)
  - [x] Final review of the whole frontend: 1 important and 11 small findings, fixed and seen in the browser (see the update above); one left on purpose (the 574 kB download)
  - [x] Pushed to GitHub, branch `wassal-web`
  - [x] Files reorganized (Seif, 2026-12-08): `Models/` one file per table, `Data/Configurations/` one EF configuration per table, the backend split into folders by job, the SRS moved into `docs/`. Checked: same database SQL, same API description, self-test, every leader page in the browser
  - [x] Pull request #1 merged into `main` on 2026-12-08: https://github.com/SeifAhmed17/wassal/pull/1
  - [x] Pull request #2 merged into `main`: the files reorganization and the README: https://github.com/SeifAhmed17/wassal/pull/2
  - [ ] Limit repeated login attempts — deferred by Seif on 2026-12-08 ("not now"); recommended by both final reviews
  - [x] Deploy script `deploy/deploy.ps1`: tried with `-BuildOnly`, the built site served the app, icons and API on this machine
  - [x] Database on MonsterASP (Seif, 2026-12-08): connected, the migration applied, 14 empty tables; settings in the git-ignored `deploy/api-settings.json`
  - [x] Website on MonsterASP: deployed to http://wassal.tryasp.net/ (2026-12-08). Checked: pages, Swagger (36 endpoints), 401 without a login, manifest, page not cached, the first-start data in the database
  - [x] HTTPS on the site: SSL turned on by Seif (2026-12-08). Let's Encrypt certificate until 4 March 2027; HTTP redirects to HTTPS; the login cookie is Secure
  - [x] Live leader password set to Seif's choice (in the database, verified against the stored hash); no forced change
  - [ ] Walk through the live link on a phone (spec section 8). Seif logs in as `leader@wassal.app`
  - [x] Visual Studio solution `Wassal.slnx`, and the folder renamed to `d:\wassal`
  - [x] SRS checked against the built code, PDF made again (13 pages)
  - [x] SRS without the comparison with the console program (Seif, 2026-12-08); PDF rebuilt, 13 pages
- [!] Confirm constraints — blocked on Seif: deadline, team size, deliverables
- [ ] Prepare the demo / presentation

## Files

| File | What it is |
|---|---|
| `README.md` | What Wassal is, the folder map, how to run it |
| `Wassal.slnx` | The Visual Studio solution: the backend project, the README, PROGRESS and the SRS |
| `backend/Program.cs` | Startup: secrets, Identity, JWT, errors, Swagger, the forced-password-change rule |
| `backend/Algorithms/` | `Graph.cs`: adjacency list, Dijkstra and Prim with a priority queue, in the style of Seif's CP notebook. `TripPlanner.cs`: the rider's trip, Prim's tree from the shop walked in preorder |
| `backend/Models/` | One class per table; `Order.cs` holds the order rules |
| `backend/Data/` | `AppDbContext.cs` (the tables' lengths, indexes and keys), the seed (`DbSeeder.cs`, `MapData.cs`), `Migrations/` |
| `backend/Controllers/` | Auth, Users, Map, Customers, Orders, My (the rider), Reports |
| `backend/Services/` | `CityMap.cs`: the map loaded once from the database, and the fee quote. `TokenService.cs`: the login tokens |
| `backend/Common/` | Errors, input rules, Cairo time |
| `backend/Dtos/` | `OrderView.cs`: how an order is sent to the app |
| `backend/Tests/` | `api-check.ps1`, the end-to-end check against the running API (local only) |
| `frontend/src/pages/` | The pages: `rider/` for the phone, `leader/` for the desk, plus login and password |
| `frontend/src/lib/` | The API client (token in memory only), login state, form rules, queries, the map layout, the toasts' logic |
| `frontend/src/components/` | Shared pieces: the shell and menu, dialogs, tables, the city map (Leaflet over OpenStreetMap) |
| `deploy/deploy.ps1` | Builds the API and the app together and publishes them to MonsterASP (`-BuildOnly` to build without publishing) |
| `deploy/api-settings.example.json` | The shape of the production settings; the real `api-settings.json` stays out of git |
| `docs/SRS.md` | Requirements document for the team (the source) |
| `docs/SRS.pdf` | The same document as a 14-page PDF, made from `docs/SRS.md` by `docs/srs/build-pdf.py` |
| `docs/srs/` | The SRS diagrams and the script that makes the PDF |

## Deliberately left out

- **Arabic in the console.** The Windows console does not draw Arabic properly, so the menu and the place names are in English.
- **Deleting** customers or orders. AVL delete was not seen in the lectures and is the hardest part to code.
- **Counting sort.** It sorts plain integers, not order records compared by a chosen field.
- **Open addressing** (linear, quadratic, double hashing). The table uses separate chaining only.
- **Real distances.** The 22 road lengths are rough made-up numbers.
- **Growing the hash table.** It stays at 11 slots, so chains get longer as orders are added. With the 7 demo orders there are no collisions to see yet; they appear from the 12th order.
- **Editing the map from the menu.** Places and roads are seeded once in `Database.cs`.

## Next step

Create the "Seif Ahmed" rider account from the Accounts page on the live site. This waits on Seif.

Walk through the redesigned live site on a phone, with Marwan and Borha trying their two requests. This waits on Seif:

- Open a date on Orders or Reports with the device in dark mode: the calendar should be light.
- Log in at https://wassal.tryasp.net/ as `leader@wassal.app`, with the password Seif chose, and try every page on a phone.
- Confirm the deadline, team size and what must be handed in.
