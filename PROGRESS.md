# PROGRESS — Data Structures II course project

Marks: `[x]` done and verified · `[~]` in progress · `[ ]` not started · `[!]` blocked

## 🆕 What changed in this update

_2026-12-08 (thirteenth update): the frontend is built and checked in the browser against the local API. Left: the deploy script, the SRS check, and a final review._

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

The backend, from `d:\ds-project` (needs the .NET 10 SDK and SQL Server):

- **Settings, once per machine:** user secrets in `backend/` (never a file in the repo):
  - `ConnectionStrings:DefaultConnection`
  - `Jwt:Key` (at least 32 bytes)
  - `FirstLeader:Name`, `FirstLeader:Email`, `FirstLeader:Password`
  The exact commands are in the SRS, section 12.
- `dotnet ef database update --project backend`: creates the tables. The first start seeds the map, 7 customers, 7 orders and the first leader.
- `dotnet run --project backend`: the API on `http://localhost:5250`, with Swagger at `/swagger`.
- `dotnet run --project backend -- --test`: the self-test, which needs no database.
- `powershell -ExecutionPolicy Bypass -File backend/api-check.ps1 -LeaderEmail <email> -LeaderPassword <password>`: the end-to-end check, run against the local API only (it adds test riders and orders).

The frontend, from `d:\ds-project\frontend` (needs Node):

- `npm install`, once.
- `npm run dev`: the site on `http://localhost:5174`. It passes `/api` to the backend on 5250, so start the backend first.
- `npm run check`: formatting, lint, types and the 25 tests.
- `npm run build`: the production files in `frontend/dist`.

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

The table above is the console version. The web app keeps lectures 4 and 6, and lecture 1 only through the preorder walk of the spanning tree in the rider's trip. Lectures 2 (AVL), 3 (sorting) and 5 (hashing) are removed, by Seif's choice on 2026-12-07.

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
- [x] SRS for the team — rewritten for Wassal on 2026-12-08: `SRS.md` and `SRS.pdf` (13 pages, 4 diagrams), made with `py docs/srs/build-pdf.py`. Describes the design; checked against the built code in the last build task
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
  - [x] Orders: assign, move, cancel, "not delivered" with a reason, delivered with the money collected, prepaid, leader fixes. Every rule in the self-test; the API paths in `api-check.ps1`
  - [x] Money and sales: each rider's total for a chosen day, daily sales for a date range, the rider's own history. Exercised against the API
  - [x] Delivery fee: 15 + 2 × km, stored with each order, settings in `appsettings.json`. In the self-test; the quote gives 97 for Makadi (41 km)
  - [x] Rider trip (`TripPlanner.cs`) and its brute-force check: 30 random sets, always between the best and twice the best
  - [x] Frontend: HHMS stack and look, rider pages for the phone, leader pages, the SVG map. 15 steps, each reviewed; 25 tests
  - [x] Checked in the browser, locally: the full walk-through against the API (see the update above)
    - [x] Accounts: add riders; forced password change at first login
    - [x] New order: known mobile fills in, unknown mobile saves the customer; fee and km shown
    - [x] Assign across areas, move to another rider
    - [x] Rider trip: next stop, stop numbers on the map, route drawn, km total
    - [x] Delivered (cash, amount changed), prepaid, stop ticked
    - [x] Not delivered with a reason; leader toast; reason on Assign and Orders
    - [x] Cancel, Undo delivered, Fix amount; Today and Reports agree
    - [x] Rider refused on a leader page; disabled rider logged out on reload
    - [x] Map: 41 km to Makadi; Prim and Kruskal 76 km, 14 roads
    - [x] "New order for you" during a trip; the order waits for the next trip
    - [ ] Not seen: the 15-minute logout without a reload, and actually closing the browser (the cookie lasts 7 days)
  - [ ] Final review of the whole frontend, then push
  - [ ] Limit repeated login attempts before going live (recommended by the final review; Seif decides)
  - [!] Online on MonsterASP — blocked on Seif: a new site with its `.publishsettings` file, a new SQL Server database with its connection string, and whether the plan allows a second site and database
  - [ ] SRS checked against the built code, PDF made again (frontend plan, task 18)
- [!] Confirm constraints — blocked on Seif: deadline, team size, deliverables
- [ ] Prepare the demo / presentation

## Files

| File | What it is |
|---|---|
| `backend/Program.cs` | Startup: settings, Identity, JWT, errors, Swagger, the forced-password-change rule, `--test` |
| `backend/Graph.cs` | Adjacency matrix, Dijkstra, Prim, Kruskal, density (moved from the console version) |
| `backend/TripPlanner.cs` | The rider's trip: Prim's tree from the shop, walked in preorder |
| `backend/CityMap.cs` | The map loaded once from the database; the fee quote |
| `backend/Data/` | Tables (`Entities.cs`, with the order rules), `AppDbContext.cs`, the seed, the migration |
| `backend/Controllers/` | Auth, Users, Map, Customers, Orders, My (the rider), Reports |
| `backend/SelfTest.cs` | The checks behind `--test` |
| `backend/api-check.ps1` | End-to-end check against the running API (local only) |
| `frontend/src/pages/` | The pages: `rider/` for the phone, `leader/` for the desk, plus login and password |
| `frontend/src/lib/` | The API client (token in memory only), login state, form rules, queries, the map layout, the toasts' logic |
| `frontend/src/components/` | Shared pieces: the shell and menu, dialogs, tables, the SVG city map |
| `SRS.md` | Requirements document for the team (the source) |
| `SRS.pdf` | The same document as a 13-page PDF, made from `SRS.md` by `docs/srs/build-pdf.py` |
| `docs/srs/` | The SRS diagrams and the script that makes the PDF |
| `docs/superpowers/` | The design and the two build plans |

## Deliberately left out

- **Arabic in the console.** The Windows console does not draw Arabic properly, so the menu and the place names are in English.
- **Deleting** customers or orders. AVL delete was not seen in the lectures and is the hardest part to code.
- **Counting sort.** It sorts plain integers, not order records compared by a chosen field.
- **Open addressing** (linear, quadratic, double hashing). The table uses separate chaining only.
- **Real distances.** The 22 road lengths are rough made-up numbers.
- **Growing the hash table.** It stays at 11 slots, so chains get longer as orders are added. With the 7 demo orders there are no collisions to see yet; they appear from the 12th order.
- **Editing the map from the menu.** Places and roads are seeded once in `Database.cs`.

## Next step

Write the deploy script and check the SRS against the built code (frontend steps 17 and 18), then a final review of the whole frontend and a push. The real deploy waits on Seif's MonsterASP site and database.
