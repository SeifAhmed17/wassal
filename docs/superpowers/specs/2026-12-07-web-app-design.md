# Wassal — web app design

Date: 2026-12-07 · Status: approved by Seif on 2026-12-07 · Decided with Seif in chat on 2026-12-07, in three parts (accounts and login, data and rules, pages). This version replaces the first design, which had no login and kept the AVL tree, the hash table and the sorting algorithms.

## 1. Goal

Wassal (وصّل, "deliver it") is an online app for a shop in Hurghada that delivers its orders: a pharmacy, a restaurant or a supermarket. It is used mainly by the **riders, on their phones**, and by their **leader**, the person at the shop who takes the orders and hands them out.

| Who | What Wassal does for them |
|---|---|
| Rider | Shows his orders and the best order to deliver them in, one stop at a time, with the customer's address, a call button and a Google Maps button. He marks each order delivered with the money he collected, or "not delivered" with a reason. He sees everything he has ever delivered. |
| Leader | Takes orders (the customer is found by mobile number), sees the delivery fee straight away, hands orders out to riders, and follows the day: what is waiting, what is out, what came back, and how much each rider collected. Creates the accounts. |

The course structures that remain all live in the map:

| Structure | Its job in Wassal | Lecture |
|---|---|---|
| Graph (adjacency matrix), order, size, density | The city map: 15 areas, 22 roads | 4, 6 |
| Dijkstra | The distance from the shop, which sets the delivery fee; the shortest route between two areas; the road between two trip stops | 4 |
| Prim | The minimum spanning tree of a rider's stops, which orders his trip; the cheapest network page | 4 |
| Kruskal | The cheapest network page, side by side with Prim | 4 |
| Preorder traversal | Walking the spanning tree gives the order of the stops | 1 |

Removed by Seif's choice (2026-12-07): the AVL tree (lectures 1 and 2), the hash table (lecture 5) and the five sorting algorithms (lecture 3). The database now searches and sorts.

## 2. Decisions

| Decision | Choice |
|---|---|
| Name | Wassal, replacing "Hurghada Delivery": the app, the namespace `Wassal`, the SRS, and the address `wassal.runasp.net` if free |
| Backend | ASP.NET Core Web API with controllers, .NET 10, like HHMS |
| Database | SQL Server with Entity Framework Core and migrations, like HHMS. One database on MonsterASP shared by the live site and every teammate. The database searches, filters and sorts |
| Accounts | ASP.NET Core Identity, two roles: `Leader` and `Rider`. Login by email and password. No sign-up |
| Staying logged in | Short JWT access token plus a refresh token in an HttpOnly cookie (section 4.3). Both lengths are settings |
| Frontend | The same technologies and look as HHMS (section 6) |
| Rider pages | Phone first, side menu like HHMS |
| Leader pages | Computer first, sidebar like HHMS, usable on a phone |
| UI language | English (kept by Seif after the riders became the main users) |
| Hosting | Online on MonsterASP, one site serving the API and the app, like HHMS |
| Install | The phone can add Wassal to its home screen like an app. No offline mode |
| Refresh | Pages refresh by themselves every 30 seconds and when the user comes back to them |
| Code | GitHub, `SeifAhmed17/wassal`, private |

## 3. Folders

```
ds-project/
  backend/
    Wassal.csproj            Microsoft.NET.Sdk.Web, namespace Wassal
    Program.cs               web startup; "--test" runs SelfTest instead
    Graph.cs                 moved from the root; Edge record moved into it
    TripPlanner.cs           the trip algorithm (section 5)
    CityMap.cs               singleton: the Graph loaded once, fee and distance helpers
    AppError.cs              the error type and its ProblemDetails handler
    TokenService.cs          access tokens and refresh tokens
    Input.cs                 input limits of section 4.9
    EgyptTime.cs             "a day" in Cairo time
    OrderView.cs             the order as every answer shows it
    OpenApiSetup.cs          Swagger's bearer button, from HHMS
    SelfTest.cs              the checks behind --test (section 8)
    api-check.ps1            end-to-end check of the API against a running server
    Controllers/
      AuthController.cs      login, refresh, logout, me, change password
      UsersController.cs     accounts (leader)
      MapController.cs       map, route, network
      CustomersController.cs (leader)
      OrdersController.cs    (leader)
      ReportsController.cs   today, riders by day, daily sales (leader)
      MyController.cs        the rider's orders, trip and history
    Data/
      AppDbContext.cs        Identity tables + the six tables below
      Entities.cs            AppUser, Place, Road, Customer, Order, Trip, RefreshToken
      DbSeeder.cs            roles, map, first leader, demo customers and orders
      MapData.cs             the 15 areas and 22 roads, used by the seeder and the self-test
      Migrations/
    appsettings.json         fee, token lengths, seeding switches; never a secret
  frontend/                  React app (section 6)
  deploy/
    deploy.ps1               build + Web Deploy to MonsterASP
  docs/superpowers/          this design and the implementation plan
  PROGRESS.md  SRS.md  SRS.pdf  .gitignore
```

The console files at the root go: `Program.cs` (menu), `AvlTree.cs`, `HashTable.cs`, `Sorting.cs`, `Database.cs` (SQLite), `Models.cs` and `HurghadaDelivery.csproj`. The first git commit keeps them, so no copy is needed. `Graph.cs` moves into `backend/`, and its Kruskal sorts the edges with `List.Sort` instead of our merge sort.

Controllers use `AppDbContext` directly (scoped per request), with no repository or unit-of-work layer: the queries are short and each controller owns its tables. The order rules live on the `Order` entity (section 4.5), so they are tested without a database.

## 4. Backend

### 4.1 Startup (`Program.cs`)

- `--test` in the arguments: run `SelfTest.Run()` and exit.
- Otherwise build the web app, following HHMS's `Program.cs`:
  - `AddDbContext<AppDbContext>` with `UseSqlServer(ConnectionStrings:DefaultConnection)`.
  - `AddIdentityCore<AppUser>` with roles (`IdentityRole<Guid>`), unique email, and HHMS's password rules: at least 8 characters, an upper-case letter, a lower-case letter and a digit.
  - JWT bearer authentication with `Jwt:Key`, `Jwt:Issuer`, `Jwt:Audience`, `RoleClaimType = "role"`, `NameClaimType = "sub"`, as in HHMS.
  - Controllers, ProblemDetails with the `AppError` handler, OpenAPI and Swagger UI at `/swagger` with the bearer button.
  - When `wwwroot/index.html` exists, serve it with HHMS's fallback for every path not under `api/`. Otherwise `/` redirects to `/swagger`.
- **Secrets are never in a project file.** Locally each one is a .NET user secret; online the deploy script writes them (section 7). If a needed one is missing the app stops at startup with the exact command to run, for example `dotnet user-secrets set "Jwt:Key" "<at least 32 random characters>"`:
  - `ConnectionStrings:DefaultConnection`: the shared MonsterASP database. Seif sends it to each teammate himself.
  - `Jwt:Key`: any 32+ random characters; each machine can have its own.
  - `FirstLeader:Name`, `FirstLeader:Email`, `FirstLeader:Password`: only needed while the database has no leader (section 4.3).
- `MigrateDatabaseOnStartup`: true online, false locally, as in HHMS, so a teammate's unfinished migration never touches the shared database.
- `CityMap` is a singleton. At startup it reads `Places` and `Roads` once and builds the `Graph`. The map never changes while the app runs, and the graph's methods only read it after that, so requests can share it without a lock.

### 4.2 Settings (`appsettings.json`)

| Key | Default | Meaning |
|---|---|---|
| `Delivery:BaseFee` | 15 | EGP added to every delivery |
| `Delivery:FeePerKm` | 2 | EGP per km of the shortest distance from the shop |
| `Auth:AccessTokenMinutes` | 15 | Life of an access token |
| `Auth:RefreshTokenDays` | 7 | Life of a refresh token, renewed on every use |
| `Jwt:Issuer`, `Jwt:Audience` | `Wassal` | As in HHMS |
| `MigrateDatabaseOnStartup` | false | True in the online settings |
| `SeedDemoData` | true | Add 7 demo customers and 7 orders when there are no customers |

Fee = `BaseFee + FeePerKm × distance`, whole EGP. The fee is stored on each order, so old orders keep theirs when the settings change.

### 4.3 Accounts and login

**Users.** `AppUser : IdentityUser<Guid>` adds `FullName` and `MustChangePassword`. The email is the user name. It is only a login name: Wassal never sends mail, and the email does not have to be real. Each user has one role, `Leader` or `Rider`.

**First leader.** At startup, `DbSeeder` creates the two roles if missing. If no user has the `Leader` role, it creates one from the `FirstLeader:*` settings, with `MustChangePassword = true`.

**Login.** `POST /auth/login {email, password}`:
- Wrong email or wrong password give the same 401, as in HHMS.
- After a correct password only, a disabled account gets 401 "This account is disabled. Contact your leader."
- Success returns `{ accessToken, expiresAt, user }` and sets the refresh cookie.

**Access token.** A JWT signed with `Jwt:Key`, lasting `Auth:AccessTokenMinutes`. Claims: `sub` (user id), `role`, `name`, and `mcp` = true while the user must change his password. The frontend keeps it in memory only, never in storage or a cookie.

**Refresh token.**
- 32 random bytes, base64url, sent as the cookie `wassal_refresh`: `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api/v1/auth`, lasting `Auth:RefreshTokenDays`.
- The `RefreshTokens` table keeps only its SHA-256 hash, the user and the expiry.
- `POST /auth/refresh` reads the cookie. If the hash is known, unexpired, and the account is not disabled, it deletes that row, stores a new one, sets the new cookie and returns a new access token. Otherwise it returns 401 and clears the cookie.
- So a rider who opens Wassal at least once every 7 days never types his password again.
- Ended by: `POST /auth/logout` (deletes the row and clears the cookie); disabling the account; a password reset by the leader; and a password change. The last three delete every refresh token of that user.
- `ponytail:` a stolen and already-used refresh token is simply unknown (401); there is no reuse detection across a token family. Add it if accounts ever matter more than a course project.

**Known limit:** a disabled account keeps working until its access token runs out, at most `Auth:AccessTokenMinutes`.

**Must change password.** Every account made by someone else starts with `MustChangePassword = true`: the first leader, a new account, a password reset. While the `mcp` claim is true, every endpoint outside `/api/v1/auth` answers 403 "Change your password first." A small middleware after authentication does this for every `/api` path, so a new endpoint cannot forget it. (A default authorization policy would not work: ASP.NET skips the default policy on endpoints that name a role.) Changing the password clears the flag, deletes the user's refresh tokens and returns a fresh token pair, so the current phone stays logged in.

**Endpoints** (`/api/v1/auth`, any logged-in user unless marked):

| Method and path | Body | Returns |
|---|---|---|
| `POST /auth/login` | `{email, password}` | Token pair. No login needed |
| `POST /auth/refresh` | — (cookie) | Token pair. No login needed |
| `POST /auth/logout` | — (cookie) | 204 |
| `GET /auth/me` | — | `{id, name, email, role, mustChangePassword}` |
| `POST /auth/change-password` | `{currentPassword, newPassword}` | Token pair. 400 when the current password is wrong or the new one breaks the rules |

**Accounts** (`/api/v1/users`, leader only):

| Method and path | Body | Returns |
|---|---|---|
| `GET /users` | — | `[{id, name, email, role, active}]`, leaders first, then by name |
| `POST /users` | `{name, email, role, password}` | 201. 409 when the email exists |
| `POST /users/{id}/disable` | — | 204. Locks the account out (HHMS's way: lockout until `DateTimeOffset.MaxValue`) and deletes its refresh tokens. 409 for the leader's own account |
| `POST /users/{id}/enable` | — | 204 |
| `POST /users/{id}/reset-password` | `{password}` | 204. Sets `MustChangePassword` and deletes the refresh tokens |

A disabled rider keeps his orders. The leader moves them to another rider.

### 4.4 Data

| Table | Columns |
|---|---|
| `Places` | `Id` (0 to 14, set by the seeder, not an identity column: the graph uses it as a matrix index), `Name` |
| `Roads` | `Id`, `FromPlaceId`, `ToPlaceId`, `Km` |
| `Customers` | `Id`, `Name`, `Phone` (unique index), `PlaceId`, `Address` |
| `Orders` | `Id`, `CustomerId`, `PlaceId`, `Address`, `Description`, `Price`, `DistanceKm`, `DeliveryFee`, `Prepaid`, `RiderId?`, `TripId?`, `TripStop?`, `CollectedAmount?`, `NotDeliveredReason?`, `CreatedAt`, `DeliveredAt?`, `CancelledAt?`, `RowVersion` |
| `Trips` | `Id`, `RiderId`, `StartedAt` |
| `RefreshTokens` | `Id`, `UserId`, `TokenHash` (unique index), `ExpiresAt` |

Plus the Identity tables (`AspNetUsers` with `FullName` and `MustChangePassword`, `AspNetRoles`, `AspNetUserRoles`, and the others Identity creates).

- Place 0 is renamed from `Warehouse` to `Shop`. Every distance and every trip starts there.
- An order copies the customer's area and address when it is created. Editing the customer later does not change old orders.
- Times are stored in UTC. "A day" always means a day in Egypt's time (`Africa/Cairo`, falling back to `Egypt Standard Time` on Windows), so the reports are right whatever the server's clock is.
- `RowVersion` is a SQL Server `rowversion`. If two people change the same order at once, the second save fails and gets 409 "This order was changed by someone else. Reload and try again." This matters because orders carry money.
- Foreign keys: roads, customers and orders to places; orders to customers; orders and trips to users; orders to trips. Deleting a customer is refused while he has orders, so no cascade is needed.
- One migration, `InitialCreate`. The database does not exist yet, so nothing moves.

**Seeding** (`DbSeeder`, at every start, each step only when needed): the roles; the map when `Places` is empty (15 places, 22 roads, as in the console version); the first leader; and, when `SeedDemoData` is true and there are no customers, the 7 demo customers of the console version, with fake phones `01000000000` to `01000000006` and made-up addresses, each with one new order.

### 4.5 Orders

**Status** is not a column. It is worked out from the others, so it can never disagree with them:

| Status | When |
|---|---|
| `Cancelled` | `CancelledAt` is set |
| `Delivered` | `DeliveredAt` is set |
| `WithRider` | `RiderId` is set |
| `New` | otherwise. If `NotDeliveredReason` is set, the order was sent back by a rider and the reason is shown |

**Rules**, as methods on `Order`. Each one throws a 409 `AppError` when the order is in the wrong state, so the controllers only load, call and save:

| Method | Allowed from | Effect |
|---|---|---|
| `Assign(riderId)` | `New`, `WithRider` | Sets the rider; clears `TripId`, `TripStop` and `NotDeliveredReason` |
| `Cancel(now)` | `New`, `WithRider` | Sets `CancelledAt`; clears the trip |
| `Deliver(amount, now)` | `WithRider` | Sets `DeliveredAt` and `CollectedAmount`. A prepaid order always stores 0 |
| `SendBack(reason)` | `WithRider` | Clears the rider and the trip, sets `NotDeliveredReason`, so it is `New` again |
| `Undeliver()` | `Delivered` | The leader's fix: clears `DeliveredAt` and `CollectedAmount`, back to `WithRider` with the same rider |
| `FixAmount(amount)` | `Delivered` | The leader's fix for a wrong amount |
| `Edit(...)` | `New`, `WithRider` | Area, address, description, price, fee, prepaid. A new area means a new distance and fee, and the order leaves its trip |
| delete | anything but `Delivered` | Removes the row |

The controller adds what the entity cannot know: the rider must be an active user in the `Rider` role; a rider may only touch his own orders.

**Endpoints** (`/api/v1/orders`, leader only):

| Method and path | Body or query | Returns |
|---|---|---|
| `GET /orders` | `?date=YYYY-MM-DD` (default today), `status`, `riderId` | Orders created that day, newest first |
| `GET /orders/open` | — | Every `New` and `WithRider` order, whatever its date, sorted by area then age. Used by the assign page |
| `GET /orders/quote` | `?placeId=` | `{distanceKm, deliveryFee}`, for the order form. 400 for an unknown area, 409 when the shop has no road to it |
| `POST /orders` | `{customerId}` or `{newCustomer: {name, phone, placeId, address}}`, plus `{placeId?, address?, description, price, deliveryFee?, prepaid}` | 201 with the order. A new customer and his order are saved together. Area and address default to the customer's; the fee defaults to the formula. 409 when a new customer's phone already exists |
| `PUT /orders/{id}` | the editable fields | The order |
| `DELETE /orders/{id}` | — | 204 |
| `POST /orders/assign` | `{orderIds: [1 to 50], riderId}` | 204. All or nothing: if one order cannot be assigned, none is |
| `POST /orders/{id}/cancel` | — | The order |
| `POST /orders/{id}/undeliver` | — | The order |
| `PUT /orders/{id}/amount` | `{collectedAmount}` | The order |

**An order** in every answer: `{ id, createdAt, status, customer: {id, name, phone}, placeId, placeName, address, description, price, deliveryFee, total, distanceKm, prepaid, rider: {id, name} | null, collectedAmount, deliveredAt, cancelledAt, notDeliveredReason, tripStop }`. `total` is price plus fee.

### 4.6 Customers

`/api/v1/customers`, leader only.

| Method and path | Body or query | Returns |
|---|---|---|
| `GET /customers` | `?search=` | Customers whose name contains it or whose phone starts with it, A to Z, at most 100 |
| `GET /customers/by-phone` | `?phone=` | One customer with his order count, or 404. Used by the order form |
| `POST /customers` | `{name, phone, placeId, address}` | 201. 409 when the phone exists |
| `PUT /customers/{id}` | the same | The customer. 409 when the new phone belongs to someone else |
| `DELETE /customers/{id}` | — | 204. 409 "This customer has orders, so he cannot be deleted." when he has any |

Phones are stored as digits only: spaces, dashes and a leading `+` are removed before saving and searching.

### 4.7 The rider (`MyController`)

`/api/v1/my`, rider only. Every query filters on the logged-in rider's id, so another rider's order answers 404, never 403, and gives nothing away.

| Method and path | Body | Returns |
|---|---|---|
| `GET /my/trip` | — | `{ trip, waiting }`, below |
| `POST /my/trip` | — | Starts a trip (section 5). 409 "You have no orders to deliver." when there are none |
| `POST /my/orders/{id}/deliver` | `{collectedAmount}` | The order |
| `POST /my/orders/{id}/not-delivered` | `{reason}` | 204 |
| `GET /my/history` | — | `[{ date, orders, collected }]`: every delivered order of his, newest day first |

`GET /my/trip`:
- `trip` is his latest trip, as long as it still has an order that is `WithRider`; otherwise null. It holds `{ id, startedAt, stops: [{ number, placeId, placeName, done, orders }], legs, totalKm }`. Delivered orders stay in their stop, marked done, so the stop numbers never move during the trip. Orders that left the trip (moved, cancelled, sent back) are not shown, and a stop left with none is skipped.
- `waiting` holds his `WithRider` orders that are not in that trip: the ones handed to him while he was out, or all of them when there is no trip.

`ponytail:` `GET /my/history` returns everything. A shop with a few thousand deliveries per rider is fine; page it by month when it is not.

### 4.8 Map and reports

`/api/v1/map`:

| Method and path | Who | Returns |
|---|---|---|
| `GET /map` | Leader and rider (the trip page draws it) | `{ places, roads, order, size, maxEdges, density, densityKind }` |
| `GET /map/route?from=&to=` | Leader | `{ places: [id, ...], distanceKm }`. 400 for an unknown area, 409 when there is no road between them |
| `GET /map/network` | Leader | `{ prim: {roads, totalKm}, kruskal: {roads, totalKm} }`, Prim starting from the shop |

`/api/v1/reports`, leader only:

| Method and path | Returns |
|---|---|
| `GET /reports/today` | `{ waiting, sentBack, withRiders, deliveredToday, riders: [{ id, name, inHand, delivered, collected }] }`. `waiting` counts every `New` order and `sentBack` the ones among them with a reason. Riders are the active ones |
| `GET /reports/riders?date=` | `[{ id, name, delivered, collected }]` for that day; every rider who delivered that day, disabled or not |
| `GET /reports/daily-sales?from=&to=` | `[{ date, orders, sales }]`, one row per day including empty days. `sales` is price plus fee of the orders delivered that day, prepaid ones included. Default: the last 30 days. At most 366 days |

### 4.9 Errors and input limits

Errors are ProblemDetails, as in HHMS: `AppError(status, title, detail)` thrown anywhere becomes `{status, title, detail}`. The frontend shows `detail` in a toast. 400 bad input, 401 not logged in, 403 not allowed, 404 not found, 409 conflict or wrong state. A rejected request never changes the database.

| Field | Rule |
|---|---|
| Person name (customer or user) | Trimmed, 2 to 60 characters |
| Email | A valid address, at most 100 characters |
| Password | Identity's rules (section 4.1) |
| Phone | After cleaning, 7 to 15 digits |
| Address | Trimmed, 3 to 200 characters |
| Description | Trimmed, 1 to 200 characters |
| Price | Whole EGP, 0 to 100,000 |
| Delivery fee | Whole EGP, 0 to 10,000 |
| Collected amount | Whole EGP, 0 to 200,000 |
| Not-delivered reason | Trimmed, 3 to 200 characters |
| Area | An existing place id, 0 to 14 |
| Dates | `YYYY-MM-DD`; a range has `from` ≤ `to` and at most 366 days |
| Assign | 1 to 50 order ids; repeats count once |

## 5. The rider's trip

**Starting a trip** (`POST /my/trip`), pressed by the rider at the shop:

1. Take all his `WithRider` orders. Their areas are the stops; several orders to one area make one stop. Orders to the shop's own area (place 0) make stop 0, delivered first as he leaves, at 0 km.
2. `TripPlanner.Plan(graph, shop, places)`:
   1. **Distances:** Dijkstra from the shop and from every stop gives the shortest distance and road between every pair.
   2. **Tree:** a small complete graph on the shop and the stops, weighted by those distances; Prim from the shop gives its minimum spanning tree.
   3. **Order:** walk the tree in preorder from the shop (a stop, then its children in the order Prim added them), then go back to the shop.
3. Save a new `Trip`, and on each order its `TripId` and the `TripStop` number of its area. Orders from an older trip of his that were still out are moved into this one.

**Showing a trip** (`GET /my/trip`) rebuilds the legs from the saved stop numbers: shop → stop 1 → … → last stop → shop, each leg's road from Dijkstra's `prev` array. The order was fixed when the trip started, so it does not change while the rider is out. If it were worked out again on every visit it would start from the shop each time and could reorder the stops half-way through.

**Guarantee:** the trip is never longer than twice the best possible round trip through the same stops. The spanning tree is shorter than the best round trip; the preorder walk follows each tree edge at most twice; and skipping stops already visited never makes it longer, because shortest-path distances obey the triangle inequality. This is the classic spanning-tree method for the travelling salesman problem.

`TripPlanner` returns `TripPlan(List<int> Stops, List<TripLeg> Legs, int TotalKm, List<Edge> Tree)` (not `Trip`, which is the table) with `TripLeg(int From, int To, List<int> Places, int Km)`, and offers `Legs(graph, shop, stops)` for rebuilding a saved trip. It uses the existing `ShortestPaths` and `Prim`; `Graph` gains nothing.

## 6. Frontend

### 6.1 Technologies (the same as HHMS)

React 19, TypeScript, Vite, Tailwind 4, `react-router-dom` 7, TanStack Query 5, `axios`, Formik and Yup, `sonner`, `lucide-react`, `react-icons`, `clsx` and `tailwind-merge`, Vitest and Testing Library, ESLint and Prettier, npm. Versions as in HHMS's `package.json`.

Not taken: `js-cookie` (the server sets the only cookie) and the Lovable integration.

### 6.2 Look

- `styles.css` copied from HHMS: the same colours, Inter font and radius.
- UI pieces copied from HHMS: `button`, `input`, `label`, `skeleton`, `sonner`, `cn()`, and from `common.tsx` `PageHeader`, `Panel`, `EmptyState`, `FieldError`, `SubmitButton`.
- The layout follows HHMS's `shell.tsx`: the brand ("Wassal", a truck icon), links that depend on the role, white cards. On a phone the sidebar becomes HHMS's menu button and side menu, for the rider and the leader alike.
- Small windows (deliver, not delivered, confirm delete) use the browser's own `<dialog>` element.
- Loading shows skeletons; errors show a toast with the server's message.

### 6.3 Login and tokens

- `src/lib/api.ts`: one `axios` instance with base URL `/api/v1` and `withCredentials`. It keeps the access token in a module variable and adds it to each request.
- On a 401 it calls `POST /auth/refresh` once and repeats the request. Requests that fail together share one refresh call. If the refresh fails, it goes to `/login`.
- On page load the app calls `/auth/refresh` first, so a rider whose cookie is still good lands straight on his trip.
- `src/lib/auth.tsx`: the user, `login`, `logout`. Routes check the role. A user with `mustChangePassword` can only reach `/change-password`.

### 6.4 Pages

**Everyone**

| Path | Page |
|---|---|
| `/login` | Email and password |
| `/change-password` | Current and new password. Forced on first login |
| `/` | Goes to `/trip` for a rider and `/today` for a leader |

**Rider** (phone first)

| Path | Page |
|---|---|
| `/trip` | **Next stop** at the top in large type: customer name, address, area, the orders there (description, total, or "Prepaid"), a call button (`tel:`), a Google Maps button, and "Delivered" and "Not delivered". **The other stops** below, in order, done ones ticked. **Our map** at the bottom with the trip drawn and the stops numbered. With no trip: his orders and a "Start trip" button. Orders handed to him while he is out sit in their own "Waiting for your next trip" box |
| `/history` | Every delivery, grouped by day, with the day's collected total |
| `/account` | Name and email, change password, log out |

- "Delivered" opens a window with the total already filled in; he can change it and confirms. For a prepaid order it says "Prepaid: collect nothing" and only asks to confirm.
- "Not delivered" opens a window where the reason must be written.
- The Google Maps button opens `https://www.google.com/maps/search/?api=1&query=` with the address, the area and "Hurghada, Egypt".

**Leader** (computer first)

| Path | Page |
|---|---|
| `/today` | Four numbers: waiting, sent back, with riders, delivered today. A table of the active riders: orders in hand, delivered today, collected today |
| `/orders` | A day picker (today by default) and status and rider filters; the orders table with edit, delete, cancel, and the fixes for delivered orders; the reason on sent-back orders. **New order** form: the mobile number first. A known customer fills in his name, area and address; a new one is completed in the same form. The fee appears as soon as the area is known and can be changed. A "Prepaid" box |
| `/assign` | Every waiting order, sorted by area, with checkboxes; pick a rider; "Assign". The same page moves orders that are already with a rider |
| `/customers` | Search by name or mobile; add, edit, delete |
| `/reports` | Rider money for a chosen day; daily sales for a date range (last 30 days by default) |
| `/map` | Three tabs over the same map: **Map** (order, size, max edges, density, sparse or dense), **Shortest route** (from and to, the route drawn, km), **Cheapest network** (Prim or Kruskal drawn, both totals side by side) |
| `/accounts` | Accounts table; add a leader or a rider with a first password; disable, enable, set a new password |

### 6.5 The map

- One component, `CityMap`, plain SVG, no library. It takes the places, the roads, and what to highlight: roads, numbered stops, done stops greyed. It scales with the screen through `viewBox`.
- Each area's position is a constant in `src/lib/map-layout.ts`, roughly like Hurghada from El Gouna in the north to Makadi in the south, with the Red Sea on the east. It is a diagram, not a real map, just as the distances are approximate.
- The shop is drawn in a different colour.

### 6.6 Refresh and install

- TanStack Query refetches every 30 seconds and when the window gets focus again (its built-in `refetchInterval` and `refetchOnWindowFocus`).
- A small toast says "New order for you" when the rider's orders gain one, and "An order was sent back" when the leader's sent-back count grows.
- `public/manifest.webmanifest` with the name, the theme colour, `display: standalone` and 192 and 512 px icons, so the phone can add Wassal to its home screen. No service worker, so nothing works offline.

## 7. Deploy

`deploy/deploy.ps1`, built from HHMS's `deploy/deploy-api.ps1`:

1. `dotnet publish backend -c Release` into a temp folder.
2. `npm ci` if needed and `npm run build` in `frontend/`, then copy `dist/` into the publish folder's `wwwroot/`.
3. `-BuildOnly` stops here, to try the site locally.
4. Write `appsettings.Production.json` into the publish folder from `deploy/api-settings.json`: the connection string, `Jwt:Key`, `FirstLeader:*` and `MigrateDatabaseOnStartup: true`.
5. Web Deploy (`msdeploy`, already on this machine for HHMS) with the `.publishsettings` file from the MonsterASP panel and `AppOffline`, as in HHMS.

`deploy/api-settings.json` and `*.publishsettings` hold passwords. `.gitignore` keeps them, `bin/`, `obj/`, `node_modules/`, `dist/` and `appsettings.Production.json` out of git, and they are never handed in or sent around.

On its first start online the app runs the migration, then adds the roles, the map, the first leader and the demo data.

## 8. Testing

- **Backend self-test** (`dotnet run -- --test` in `backend/`), no database needed:
  - The graph checks of the console self-test (density, Dijkstra, Prim and Kruskal both 14 roads and 76 km, shop to Makadi 41 km). The AVL, hash table and sorting checks go with their code.
  - Fee formula.
  - Status and every order rule of section 4.5: each allowed move, each refused move, and that a prepaid order stores 0.
  - The Cairo day: an order at 23:30 Cairo time on a given day counts for that day, not the next.
  - Trip, worked by hand: roads S-A 2, A-B 2, B-C 3, S-C 5, places [3, 1, 2, 1] give stops S, A, B, C, 12 km, and a last leg [3, 0].
  - Trip against brute force: on the seeded map, 30 random sets of 2 to 6 areas; try every order of stops and check our trip is at least the best and at most twice the best.
- **Frontend** (Vitest): the refresh logic (two requests that fail together cause one refresh), the Yup rules of each form, and the helper that turns a route into highlighted roads.
- **In the browser, locally then on the live link**, with one leader and two riders:
  - First login forces a password change.
  - The leader adds an order for a known phone and one for a new customer, and sees the fee.
  - Assigning, starting a trip, and the stop order on the map.
  - Delivering cash and prepaid orders, and "not delivered" coming back with its reason.
  - Cancelling, the leader's fixes, the reports.
  - A rider cannot open the leader's pages, and gets 404 on another rider's order.
  - A disabled rider is logged out within 15 minutes.
  - Closing and reopening the phone browser keeps the rider logged in.
  - Adding to the home screen.

## 9. Documents

- `SRS.md` rewritten for Wassal: the shop and its two users, the requirements of this design, the structures that remain and why, the database (which now searches and sorts), the code map for the team, how to run it. `SRS.pdf` made again from it.
- `PROGRESS.md` updated as each part lands.

## 10. Out of scope

- Push notifications and offline use. Riders' live location.
- Handing money over and settling it with the leader: the leader sees each rider's total only.
- An item catalogue; an order is a description and a price.
- A customer-facing app, sign-up, and mail of any kind (including "forgot password": the leader sets a new one).
- More than one shop; more than one rider per order.
- Arabic UI; real coordinates and real road distances.
- Refresh-token reuse detection beyond rotation (section 4.3).

## 11. Open items and risks

- **Needs Seif:** a new site on MonsterASP (`wassal` if free) with its `.publishsettings` in `deploy/`, and a new SQL Server database there. Its connection string, a `Jwt:Key` and the first leader's name, email and password go in `deploy/api-settings.json`.
- **Risk: the MonsterASP plan.** HHMS already uses a site and a database on the account. If the plan allows only one of each, Wassal needs another account or a paid plan.
- **Development writes are real.** Every order, account or delivery a teammate makes while trying the app goes into the shared database and shows on the live site at once. Fine for a course project with no real shop yet.
- **The connection string reaches every teammate.** Seif sends it to each one himself; it lives only in their user secrets.
- **Course coverage is smaller.** Lectures 4 and 6 are covered in full; lecture 1 only through the preorder walk; lectures 2, 3 and 5 are gone. Seif chose this knowingly. If the grade counts topics, this may cost marks.
