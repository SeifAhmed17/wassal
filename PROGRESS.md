# PROGRESS — Data Structures II course project

Marks: `[x]` done and verified · `[~]` in progress · `[ ]` not started · `[!]` blocked

## 🆕 What changed in this update

_2026-12-08 (eleventh update): design approved, both build plans written, the team's SRS rewritten for Wassal as a 13-page PDF, Claude taken out of the repo's contributors. Nothing built yet._

- **SRS for the team rewritten for Wassal** (Seif asked for a PDF that explains the app to the team): `SRS.md` and `SRS.pdf`, 13 pages, in English like the app.
  - Sections 1 to 4 cover what the app does: the two users, a day at the shop, 13 functional requirements and every page.
  - Sections 5 to 12 cover how it works: the algorithms with a worked trip example and the "at most twice the best" argument, the tables, the API, security and money rules, testing, the code map (five areas, one per teammate or pair), and how to run it.
  - Four diagrams in `docs/srs/`: a day at the shop, how the parts fit, the life of an order, and the trip example.
  - `py docs/srs/build-pdf.py` makes the PDF again after any edit. It needs Python's `markdown` package once, and prints with Chrome. I built the PDF and checked every page: the diagrams show, the tables are whole, and no page is left half empty.
  - It describes the design, because the app is not built yet; its status line says so. The frontend plan's last task now checks it against the built code instead of writing it from scratch.

- **Design approved** (Seif: "تمام، كمّل"). The design file now says so.
- **Backend plan written:** `docs/superpowers/plans/2026-12-07-wassal-backend.md`. It has 13 tasks, each with its full code, the commands to run, the expected output and a commit:
  - 0: branch `wassal-web`. 1: the project, with the graph moved in. 2: the trip planner, checked against brute force. 3: order rules, delivery fee, Cairo days and input limits, all in the self-test.
  - 4: database, seeding, startup and Swagger. 5: login and refresh tokens. 6: accounts. 7: map. 8: customers. 9: orders. 10: the rider's trip and history. 11: reports.
  - 12: `api-check.ps1`, one script that re-checks the money and security paths end to end.
  - Until Seif's MonsterASP database exists, the build uses a local `Wassal` database on this machine's SQL Server. I checked that SQL Server is running here and that `sqlcmd` is installed. Test accounts such as `leader@wassal.test` exist only in that local database.
  - The self-review against the design found one gap, now fixed: editing an order is now a rule on the order like the others, as the design says, with two new self-test checks.
- **Frontend and deploy plan written:** `docs/superpowers/plans/2026-12-07-wassal-frontend.md`, 18 tasks:
  - 1 to 5: the project, the API client with one shared token refresh, the form rules, the app shell and login, and the map component.
  - 6 to 14: one page per task (Map, Trip with the two dialogs, History and Account, Today, Orders, Assign, Customers, Reports, Accounts).
  - 15 to 18: the automatic refresh notices and the home-screen icon, a full check and browser walk-through, `deploy.ps1`, and the SRS check.
  - It has 25 frontend tests in all. Tasks 6 to 14 all touch `App.tsx`, so they run one after another. The walk-through and the deploy need the backend done first.
  - I checked it against the backend plan: every request body and every answer the pages read match field for field.
- **Claude taken out of the GitHub contributors** (Seif: "شيل نفسك من الcontributors دايما"):
  - The one pushed commit was reworded without the `Co-Authored-By: Claude` line and force-pushed (`38b8332`). GitHub can take a while to refresh its contributors list.
  - The plans no longer add that line to commits.
  - The rule is now in Seif's global instructions, so it holds in every project.

_Earlier, 2026-12-07 (tenth update): the design changed a lot after the design file was written. Nothing built yet._

- **Database rule dropped** (Seif: "نشيلها"). The database now searches and sorts, so every page shows fresh data, even with several copies of the app running.
- **AVL tree and hash table removed** (Seif: "نشيلهم خالص"). Lectures 2 and 5 are no longer covered. The "must include a tree" requirement is now met by the minimum spanning tree and its preorder walk in the rider's trip.
- **Login added. The app is now mainly for the riders, on their phones.** There are two kinds of user:
  - Leader (the riders' team leader; Seif's idea, called "employee" before): customers, orders, assigning orders to riders, creating accounts, and each rider's collected total for today.
  - Rider: his own orders and trip, marking an order delivered, and recording the money he collected.
- **Accounts:**
  - Login is by email and password. Seif changed this from mobile number; the email is only a login name, and no mail is ever sent.
  - There is no sign-up. The leader creates every account; the first leader account comes from the server settings.
  - A new account must change its password at first login. The leader can disable an account and can reset a forgotten password.
- **Staying logged in** (Seif asked for longer than 12 hours, with a refresh token):
  - Both lengths are server settings, so they change without touching code (Seif): `Auth:AccessTokenMinutes` (default 15) and `Auth:RefreshTokenDays` (default 7).
  - The access token lasts 15 minutes and lives only in the page's memory.
  - The refresh token lasts 7 days and is renewed on every use, so a rider who works at least once a week never types his password again.
  - The refresh token sits in an HttpOnly cookie that page scripts cannot read. The server keeps only its hash. Logging out, a disabled account, or a password reset or change ends it.
  - `js-cookie` is no longer needed.
  - Known limit: a disabled account keeps working for at most 15 minutes, until its access token runs out.
- **Part 2 (data and rules) decided in an interview, at Seif's request:**
  - Customers: a customer is identified by mobile number, which must be unique; names may repeat. A customer has an area (one of the 15) and a written address (street, building, floor) for the rider.
  - Orders: a written description ("2 pizza + Pepsi") and a price, with no item list.
  - Payment: cash to the rider, or paid in advance (InstaPay, for example). A prepaid order covers the goods and the delivery fee, so the rider collects nothing.
  - Delivery fee: the formula fills it in, and the leader can change it on a given order, for example to zero for free delivery.
  - Assignment: the leader assigns orders after creating them, on a separate screen, and can move an order to another rider until it is delivered.
  - Cancelling: the leader can cancel any undelivered order. The rider can mark an order "not delivered" with a reason, and it goes back to the leader to assign again or cancel.
  - Mistakes: only the leader fixes a wrong "delivered" mark or a wrong amount.
  - Editing: the leader edits customers and undelivered orders and can delete them. A customer with orders cannot be deleted; the server refuses and says why.
  - Trip: fixed when the rider presses "Start trip" at the shop, and kept until he finishes it. Orders assigned while he is out wait for the next trip.
  - Rider sees: the customer's name, mobile (tap to call) and address, plus everything he has ever delivered.
  - Leader sees: each rider's deliveries and collected total for any chosen day (today by default), and daily sales from one date to another (the last 30 days by default).
  - **Sorting removed** (Seif: "نشيلها خالص"). The five sorting algorithms and the comparison report go. Kruskal uses .NET's own sort for its edges instead of our merge sort.
- **Part 3 (pages) decided in an interview:**
  - Rider, on the phone, with a side menu like HHMS:
    - Trip (first page): the next stop in large type with name, address, a call button, a Google Maps button, and "Delivered" and "Not delivered". The other stops sit below it, then our SVG map with the numbered trip. With no trip, it shows his orders and the "Start trip" button.
    - "Delivered" opens a small window with the amount already filled in. A prepaid order says to collect nothing.
    - History: everything he has delivered. Account: password and log out.
  - Leader, on a computer with a sidebar like HHMS, and still usable on a phone:
    - Today (first page): counts of orders waiting, with riders, delivered and sent back, plus each rider's orders in hand and money today.
    - Orders: the new-order form starts from the customer's mobile. A known customer fills in by himself, and a new one is completed in the same form.
    - Assign: tick several waiting orders, sorted by area, and pick one rider.
    - Customers, Reports (rider money for a chosen day, daily sales) and Accounts.
    - Map: one page with three tabs: the map and its density, the shortest route, and the cheapest network.
  - All pages: English (Seif kept it). Installable on the phone's home screen, with no offline mode. Pages refresh by themselves every 30 seconds and when the rider comes back to the app.
- **The design file is out of date.** The design is being presented again in three parts:
  1. Accounts and login: revised with Seif's four comments (email, refresh token, leader, token lengths in settings). He had no further comments.
  2. Data, API and rules: decided in the interview above. Seif approved the summary.
  3. Pages: decided in the interview above. Seif approved the summary.

  The design file is now rewritten with all three parts and waits for Seif's review: `docs/superpowers/specs/2026-12-07-web-app-design.md`.
- **Code on GitHub** (Seif asked): `SeifAhmed17/wassal`, private, branch `main`. The first commit holds the console version and the old design file. `.gitignore` keeps passwords and build output out. The rewritten design file and this update are not pushed yet.

_Earlier, 2026-12-07 (ninth update): the project becomes an online web app with a real user. Design written, nothing built yet._

- **New direction, decided by Seif:** a web app, online on MonsterASP like HHMS, with the same frontend technologies as HHMS and ASP.NET Core controllers.
- **Real user:** a shop in Hurghada that delivers (pharmacy, restaurant, supermarket). Two new features give the structures real jobs:
  - The delivery fee is worked out from the shortest distance.
  - The rider's trip is planned with Dijkstra, Prim and a preorder walk, and is never longer than twice the best trip.
- **Other decisions:**
  - Only the map is drawn.
  - The console menu goes away, and `--test` stays.
  - The database moves to SQL Server with Entity Framework Core, like HHMS. It still only stores data: no `Where` and no `OrderBy`.
  - There is one database on MonsterASP for everyone, including teammates while they develop. The connection string lives in each machine's user secrets, never in a file.
  - There is no login.
  - The UI is in English.
- **New name, chosen by Seif: Wassal** (وصّل), replacing "Hurghada Delivery". It goes on the site, the code namespace, the SRS and the address (`wassal.runasp.net` if it is free).
- **Design file:** `docs/superpowers/specs/2026-12-07-web-app-design.md`, waiting for Seif to read it. Building starts after he approves.

_Earlier, 2026-12-07 (eighth update): a check-up only. No code or documents changed._

- Nothing has been edited since 2026-11-27. The only later activity is a package restore on 2026-11-28 that touched `obj/` and changed no code.
- Checked again today: the build has 0 warnings and 0 errors, and all 36 self-test checks pass.
- The real menu, run with scripted input in a temp folder, still gives the same results: density 0.21 (sparse), Warehouse to Makadi is 41 km, Prim and Kruskal both give 14 roads and 76 km, the tree holds 7 customers at height 3 and is balanced, and quick sort orders the 7 orders by price in 13 comparisons. An unknown place and a wrong menu choice show a message instead of crashing.
- Still open after 10 days: Seif has not read the SRS, has not run the program himself, and has not confirmed the deadline, team size or deliverables.

_Earlier, 2026-11-27 (seventh update):_

- Made `SRS.pdf` from `SRS.md` at Seif's request: 4 pages, A4, each page ends at a section boundary.
- `SRS.md` stays the source. If it changes, the PDF has to be made again.

_Earlier, 2026-11-27 (sixth update):_

- Wrote `SRS.md`, a short requirements document for the rest of the team: what the program does (FR1 to FR7), which structure does what and why, the database rule, what is out of scope, and a four-area split of the code.
- It is in English. Not yet read or approved by Seif.

_Earlier, 2026-11-27 (fifth update):_

- Seif chose **C#**. Idea A, "Hurghada Delivery", is now **built and working**.
- All six features were exercised through the real menu, and the 36-check self-test passes.
- Saving was confirmed across two separate runs: a customer and an order added in the first run were found in the second.
- Not done: Seif has not run it himself yet, and nothing exists for the presentation.
- Still unknown: deadline, team size, what must be handed in.

## How to run

From `d:\ds-project`:

- `dotnet run` — starts the program
- `dotnet run -- --test` — runs the self-test

Needs the .NET 10 SDK. The data is saved in `delivery.db`, created in the folder you run from; delete that file to start again from the demo data.

On another machine the first build downloads two NuGet packages (`Microsoft.Data.Sqlite.Core`, `SQLitePCLRaw.bundle_e_sqlite3`). On this machine they were already in the local cache.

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
  - [ ] Backend: move into `backend/`, SQL Server with EF Core and migrations, Identity, JWT and refresh tokens, controllers, Swagger
  - [ ] Login and accounts: two roles, first leader from the server settings, forced password change, disable, password reset
  - [ ] Orders: assign, move, cancel, "not delivered" with a reason, delivered with the money collected, prepaid, leader fixes
  - [ ] Money and sales: each rider's total for a chosen day, daily sales for a date range, the rider's own history
  - [ ] Delivery fee (stored with each order, settings in `appsettings.json`)
  - [ ] Rider trip (`TripPlanner.cs`) and its brute-force check
  - [ ] Frontend: HHMS stack and look, rider pages for the phone, leader pages, the SVG map
  - [ ] Checked in the browser, locally
  - [!] Online on MonsterASP — blocked on Seif: a new site with its `.publishsettings` file, a new SQL Server database with its connection string, and whether the plan allows a second site and database
  - [ ] SRS checked against the built code, PDF made again (frontend plan, task 18)
- [!] Confirm constraints — blocked on Seif: deadline, team size, deliverables
- [ ] Prepare the demo / presentation

## Files

| File | What it is |
|---|---|
| `Program.cs` | The menu. Every add writes to the database and to the structure together |
| `Graph.cs` | Adjacency matrix, Dijkstra, Prim, Kruskal, density |
| `AvlTree.cs` | Customers keyed by name |
| `HashTable.cs` | Separate chaining. Used three times: orders by number, customers by number, place name to place number |
| `Sorting.cs` | Selection, bubble, insertion, merge, quick, each counting its comparisons |
| `Database.cs` | SQLite tables `places`, `roads`, `customers`, `orders`, and the seeded map |
| `Models.cs` | `Customer`, `Order`, `Edge` |
| `SelfTest.cs` | The checks behind `--test` |
| `SRS.md` | Requirements document for the team (the source) |
| `SRS.pdf` | The same document as a 13-page PDF, made from `SRS.md` by `docs/srs/build-pdf.py` |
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

Seif sends the SRS to the team, and picks how the build runs: a fresh helper per task (recommended), or everything in this session.
