# Wassal — Software Requirements Specification

Data Structures II project · Faculty of Computers and AI, Hurghada University · Version 2.0, 8 December 2026

**Status.** The app is built and online at https://wassal.tryasp.net/. `PROGRESS.md` says where each part stands. Version 1.0 of this document described the console program "Hurghada Delivery"; it stays in the git history.

## 1. Introduction

### 1.1 Purpose

This document explains what Wassal does and how it is built, so that every team member can understand the whole project, explain any part of it, and find that part in the code. Sections 1 to 4 describe the app as its users see it. Sections 5 to 12 explain how it works inside.

### 1.2 What Wassal is

Wassal (وصّل, "deliver it") is an online app for a shop in Hurghada that delivers its own orders: a pharmacy, a restaurant or a supermarket. The shop has a **leader**, who takes the orders by phone and hands them out, and several **riders**, who deliver them and use Wassal on their phones.

Every delivery starts at the shop. Wassal knows the city as a map of 15 areas joined by 21 roads, and it runs the graph algorithms of the course on that map: Dijkstra sets the delivery fee and draws routes, and Prim's spanning tree with a preorder walk decides the order in which a rider visits his stops.

### 1.3 Terms

| Term | Meaning |
|---|---|
| Shop | Area number 0 on the map. Every delivery starts and ends there |
| Area | One of the 15 places on the map, for example El Dahar or Makadi. Every address has one |
| Road | A direct connection between two areas, with a length in km. There are 21. Each length is the driving distance Google Maps gives between the two areas (measured on 9 December 2026, rounded to whole km); the shop is Salta3 Burger in El Dahar |
| Leader | The person at the shop who takes the orders, hands them to riders and follows the money. Creates the accounts |
| Rider | Delivers the orders and collects the money |
| Customer | Someone who orders, known by a unique mobile number |
| Order | One delivery: a written description ("2 pizza + Pepsi"), a price, a delivery fee, an area and an address |
| Delivery fee | 15 EGP plus 2 EGP per km of the shortest distance from the shop. The leader can change it on one order |
| Prepaid | An order paid in advance (by InstaPay, for example). The rider collects nothing |
| Trip | The rider's round from the shop through his stops and back, fixed when he presses "Start trip" |
| Stop | One area in a trip. Several orders to the same area make one stop |
| Sent back | An order the rider could not deliver. He writes a reason, and it returns to the leader with his name |

## 2. Overall description

### 2.1 Users

| User | Device | What Wassal does for them |
|---|---|---|
| Rider | Phone | Shows his orders and a good order to deliver them in, one stop at a time, with the customer's address, a call button and a Google Maps button. He marks each order "Delivered" with the money collected, or "Not delivered" with a reason. He sees everything he has ever delivered, and his orders the leader cancelled |
| Leader | Computer, and it works on a phone too | Takes orders and sees the delivery fee straight away, hands orders out to riders, and follows the day: what is waiting, what is out, what came back, and how much each rider earned in delivery fees. Creates and manages the accounts |

There is no sign-up and no app for customers: customers order by phone, and the leader creates every account.

### 2.2 A day at the shop

1. A customer calls. The leader types the mobile number: a known customer fills in by himself, and a new one is added in the same form. The leader writes what the order is and its price, and the delivery fee appears as soon as the area is known.
2. The leader ticks several waiting orders and hands them to one rider.
3. At the shop, the rider presses **Start trip**. Wassal puts his stops in a good order and keeps that order for the whole trip.
4. The rider delivers stop by stop. For each order he presses **Delivered** and confirms the money collected, or **Not delivered** and writes a reason. An order that was not delivered goes back to the leader, who hands it out again or cancels it.
5. All day long the leader watches the **Today** page: orders waiting, sent back, with riders and delivered, and each rider's money.

![A day at the shop](srs/a-day.svg)

### 2.3 Technology

| Part | Technology |
|---|---|
| Backend | C# on .NET 10, ASP.NET Core Web API with controllers |
| Database | SQL Server, through Entity Framework Core with migrations |
| Accounts | ASP.NET Core Identity, JWT access tokens and refresh tokens |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, React Router 7, TanStack Query 5, Formik and Yup, Leaflet (the map, over OpenStreetMap) |
| Hosting | MonsterASP: one site serves both the app and the API |
| API documentation | Swagger, at `/swagger` |
| Code | GitHub, `SeifAhmed17/wassal` (private) |

### 2.4 How the parts fit

![How the parts fit](srs/architecture.svg)

- The browser loads the React app from the same site as the API.
- The app talks to the API in JSON, under `/api/v1`. Each request carries a short-lived access token, and a cookie that page scripts cannot read keeps the user logged in (FR1).
- The order rules are methods of the `Order` class itself, so a controller only loads an order, calls a rule and saves.
- `CityMap` builds the graph from the database once, when the app starts. The map never changes while the app runs, so every request shares the same graph.

## 3. Functional requirements

### FR1 — Logging in and staying logged in

- Everyone logs in with an email and a password. The email is only a login name: Wassal never sends mail, and the address does not have to be real.
- A wrong email and a wrong password give the same message, so nobody can find out which emails have accounts.
- A password given by someone else must be changed at the first login: the first leader's, a new account's, and one the leader sets after a reset. Until then the user can only open the change-password page.
- A login keeps the phone logged in for 7 days, and every use renews the 7 days. A rider who opens Wassal at least once a week never types his password again.
- Logging out ends the session on that device. Changing the password logs out every other device and keeps the current one.

### FR2 — Accounts (leader)

- The leader creates leader and rider accounts with a name, an email and a first password.
- The leader can disable an account, enable it again, and set a new password when someone forgets his. A disabled account cannot log in, and its open sessions end within 15 minutes.
- The leader cannot disable his own account.
- The first leader's account comes from the server's settings, the first time the app starts with no leader.
- Passwords have at least 8 characters, with an upper-case letter, a lower-case letter and a digit.

### FR3 — Customers (leader)

- A customer has a name, a unique mobile number, an area and a written address (street, building, floor).
- The leader searches by name, or by the first digits of the mobile number.
- The leader adds, edits and deletes customers. A customer who has orders cannot be deleted.
- Mobile numbers are stored as digits only: spaces, dashes and a leading `+` are removed.
- Editing a customer does not change his old orders. An order keeps the area and address it was made with.

### FR4 — Taking an order, and the delivery fee (leader)

- The order form starts with the mobile number. As it is typed, matching customers are listed under it; picking one, or typing a known number in full, fills in his name, area and address. A new customer is completed in the same form and saved together with his order.
- An order has a description, a price, a delivery fee, an area and an address (the customer's by default), and a "Prepaid" box.
- The fee appears as soon as the area is known: **15 EGP + 2 EGP per km** of the shortest distance from the shop, found by Dijkstra. Makadi, for example, is 55 km away, so its fee is 15 + 2 × 55 = 125 EGP.
- The leader can change the fee of one order, for example to 0 for a free delivery. The fee is stored with the order, so old orders keep theirs if the formula's two numbers change. Those two numbers are settings on the server.

### FR5 — The life of an order

An order is always in one of four states. The arrows show who moves it.

![The life of an order](srs/order-status.svg)

| State | Meaning |
|---|---|
| New | Waiting for a rider. If a rider sent it back, his name and his reason are shown |
| With rider | Handed to a rider and not delivered yet |
| Delivered | Delivered, with the amount collected |
| Cancelled | Cancelled by the leader |

- The state is not stored. It is worked out from the order's other fields (the cancelled time, the delivered time, the rider), so it can never disagree with them.
- Each move is a rule on the order. A move from the wrong state is refused with a message that says why, for example "Order 12 is delivered, so it cannot be cancelled."
- The leader can edit an order while it is New or With rider. If he changes its area, it gets a new distance and fee, and it leaves the rider's current trip.
- The leader can delete an order in any state except Delivered.

### FR6 — Handing orders out (leader)

- The Assign page lists every order that is New or With rider, whatever day it was made, grouped by area. Each area opens to show its orders, and can be ticked whole.
- The leader ticks up to 50 orders and picks one active rider. An order already with a rider stays with him and cannot be ticked.
- It is all or nothing: if one of the ticked orders cannot be assigned, none is.

### FR7 — The rider's trip

- A rider with orders sees them, each with its address, and a **Start trip** button, which he presses at the shop.
- Wassal then puts his stops in order (section 5.2) and saves that order. It does not change during the trip, even if he reloads the page.
- The trip page shows the **next stop** in large type: the customer's name, the address and area, the orders there with their totals (or "Prepaid"), a call button and a Google Maps button. The other stops follow, with each customer's address, done ones ticked. At the bottom, the city map shows the trip with the stops numbered.
- Orders to the shop's own area are stop 0, delivered first as he leaves.
- Orders handed to him during a trip wait in a "Waiting for your next trip" box, with their addresses.
- When nothing is left to deliver, the trip is over.

### FR8 — Delivering (rider)

- **Delivered** opens a small window with the order's total already filled in. The rider can change the amount, then confirms. For a prepaid order the window says "Prepaid: collect nothing", and Wassal stores 0 whatever is typed.
- **Not delivered** opens a window where the reason must be written. The order goes back to the leader as New, with the rider's name and the reason shown.
- A rider can only see and change his own orders. Another rider's order answers "not found".

### FR9 — The leader's fixes

Only the leader fixes mistakes:

- **A wrong amount:** he sets the right amount on a delivered order.
- **A wrong "Delivered":** he undoes it, and the order goes back to the same rider.
- **An order that is no longer wanted:** he cancels it, at any time before it is delivered.

### FR10 — Following the day (leader)

- **Today:** four numbers (waiting, sent back, with riders, delivered today) and a table of the active riders with their orders in hand, delivered today and their delivery fees today (the rider's own money, not the order money).
- **Rider money:** for a range of days (today by default, at most 366), each rider's deliveries and his delivery fees (the rider's own money, not the order money). It can be narrowed to one area.
- **Daily sales:** for a range of days (the last 30 by default, at most 366), the orders delivered each day and their value: price plus fee, prepaid orders included. Days with no sales show 0. It can be narrowed to one rider, one area, or both.
- **Orders:** the orders made on a chosen day, filtered by state and by rider.
- "A day" always means a day in Egypt's time, whatever the server's clock says.

### FR11 — The rider's history

Every order the rider has delivered, and every order of his that the leader cancelled, grouped by day, newest first, with the money he collected each day. A cancelled order is marked Cancelled, so he knows it is off. At the top: how many he delivered, how many were cancelled, the money he collected, and his delivery fees (the fee of every order he delivered, prepaid ones included).

### FR12 — The map (leader)

One page with the map of the city. The leader picks two areas and sees how far apart they are in km, with the way between them drawn on the map.

The app shows no algorithm names, graph facts or other technical details. The algorithms stay in the backend (section 5).

The map is the real street map of Hurghada (OpenStreetMap). Each area sits at the exact point its distances were measured from on Google Maps, and each road is a straight line between two areas, labelled with its real driving distance; a label hides while its road is too short on the screen, and comes back when you zoom in. The map fits the route on show, or the whole city. The rider's trip uses the same map, with his stops numbered.

### FR13 — On the phone

- Wassal can be added to the phone's home screen and then opens like an app. It does not work offline.
- Pages refresh by themselves every 30 seconds and whenever the user comes back to them. A short message says "New order for you" when a rider gets a new order, and "An order was sent back" when the leader's sent-back count grows.

## 4. Pages

**Everyone**

| Page | What is on it |
|---|---|
| Login | Email and password |
| Change password | The current and the new password. Forced at the first login |

**Rider** (made for the phone, with a side menu)

| Page | What is on it |
|---|---|
| Trip (first page) | The next stop, the other stops, and the map with the trip (FR7); with no trip, his orders and "Start trip" |
| History | Every delivery, and his orders the leader cancelled, by day, with each day's total (FR11) |
| Account | Name and email, change password, log out |

**Leader** (made for a computer, with a sidebar; usable on a phone)

| Page | What is on it |
|---|---|
| Today (first page) | The day at a glance (FR10) |
| Orders | The orders of a chosen day with filters, edit, delete, cancel and the fixes, and the **New order** form (FR4, FR9) |
| Assign | Orders to hand out or move, with checkboxes, and the rider to give them to (FR6) |
| Customers | Search, add, edit, delete (FR3) |
| Reports | Rider money and daily sales, each for a range of days, with rider and area filters (FR10) |
| Map | The map, and the distance between two areas (FR12) |
| Accounts | Add, disable, enable, set a new password (FR2) |

The app is in English. When something goes wrong, a short message in the corner of the screen gives the server's explanation.

## 5. Data structures and algorithms

This is the course part of the project, and all of it lives in the map.

| Structure or algorithm | Its job in Wassal | Lecture | File |
|---|---|---|---|
| Graph (adjacency list) | The city: 15 areas and 21 roads | 4 | `Algorithms/Graph.cs` |
| Dijkstra, with a priority queue | The distance from the shop, which sets the fee; the shortest route; the road between two trip stops | 4 | `Algorithms/Graph.cs` |
| Prim, with a priority queue | The spanning tree that orders a rider's stops | 4 | `Algorithms/Graph.cs`, `Algorithms/TripPlanner.cs` |
| Preorder traversal | Walking Prim's tree gives the order of the stops | 1 | `Algorithms/TripPlanner.cs` |

The graph and its algorithms are the team's own code, written in the style of the team's competitive-programming notebook. Each area keeps a list of its roads. Dijkstra and Prim are written the same way: a priority queue gives the next area, and an entry that is out of date is skipped when it comes out. The one difference is the test before an area is updated: Dijkstra compares the whole distance from the start (`d + w < dist[v]`), and Prim compares only the single road (`w < key[v]`).

### 5.1 The delivery fee: Dijkstra

When the app starts, `CityMap` runs Dijkstra once from the shop. The distance to each area sets that area's fee: 15 + 2 × km. From the shop to Makadi, for example, is 55 km.

### 5.2 The rider's trip: Dijkstra, Prim and a preorder walk

The very shortest round through many stops is the travelling salesman problem, which gets too slow to solve exactly as the stops grow. Wassal uses the classic spanning-tree method instead:

1. **Distances.** Dijkstra from the shop and from every stop gives the shortest distance between every pair of them.
2. **Tree.** Those distances make a small complete graph on the shop and the stops. Prim's algorithm, starting from the shop, gives its minimum spanning tree.
3. **Order.** A preorder walk of the tree from the shop (a stop, then its children in the order Prim added them) gives the order of the stops. After the last stop the rider goes back to the shop.
4. **Roads.** Between two stops in a row, the road drawn on the map is Dijkstra's shortest route.

![The trip method on a small example](srs/trip-example.svg)

**Worked example.** The roads are S–A 2, A–B 2, B–C 3 and S–C 5, where S is the shop. Prim from S takes S–A, A–B and B–C, 7 km in all. The preorder walk visits A, B, C, and the way back from C to S is 5 km, so the trip is 2 + 2 + 3 + 5 = **12 km**.

**Why it is good enough.** The trip is never longer than **twice** the best possible round:

- Take away one road from the best round and what is left is a spanning tree, so the best round is at least as long as Prim's tree.
- Walking all the way around the tree uses each tree edge twice.
- Going straight to the next stop not yet visited never adds distance, because shortest distances obey the triangle inequality.

### 5.3 What was removed, and why

On 7 December 2026 the team dropped the AVL tree (lectures 1 and 2), the hash table (lecture 5) and the five sorting algorithms (lecture 3). An online app must show fresh data on every page, even when several copies of the server run at once, so the database now searches and sorts. On 8 December 2026 density (lecture 6) went too: the map is set once and never changes, so its density was always the same 0.21 and served no purpose. On 9 December 2026 Kruskal went as well: it gave the same tree as Prim, and only an API that nothing used called it; Prim stays, because it orders the rider's stops. Also on 9 December 2026, the adjacency matrix became an adjacency list, and Dijkstra and Prim moved from round-by-round scans to a priority queue, like the team's notebook; they give the same distances and the same tree. The course topics that remain are lecture 4 (the graph, Dijkstra and Prim), and lecture 1 through the preorder walk.

## 6. Database

| Table | What it holds |
|---|---|
| `Places` | The 15 areas. The id (0 to 14) is the area's number in the graph, and 0 is the shop |
| `Roads` | The 21 roads: two place ids and the km. At every start the app makes them match `Data/MapData.cs` |
| `Customers` | Name, mobile (unique), area and address |
| `Orders` | Customer, area, address, description, price, distance, fee, prepaid, rider, trip and stop number, amount collected, who sent it back and why, and the times it was made, delivered and cancelled |
| `Trips` | One row each time a rider presses "Start trip": the rider and the time |
| `RefreshTokens` | One row per logged-in device: a hash of its token and when it runs out |
| `AspNet…` | Accounts and roles, made by ASP.NET Core Identity |

- Times are stored in UTC and shown in Egypt's time.
- Each order has a version stamp (`RowVersion`). If two saves of the same order clash at the same instant, the second is refused with 409: "This order was changed by someone else. Reload and try again." The stamp is not sent to the browser and back, so it does not catch two leaders who open the Edit form at different times: the last save wins. The moves that carry money (deliver, not delivered, cancel, undo delivered, fix amount, assign) do not depend on the form: the server checks the order's current state, and a move that no longer fits (delivering a cancelled order, undoing a delivery twice) is refused with 409. An order that is already with a rider cannot be assigned again, and a second Fix amount replaces the first. The version stamp only catches saves that clash in the same instant.
- Two EF Core migrations: `InitialCreate` makes the tables, and `SentBackBy` adds who sent an order back. On its first start the app adds the two roles, the map, the first leader, and 7 demo customers with one order each (fake mobiles `01000000000` to `01000000006`).
- One SQL Server database on MonsterASP is shared by the live site and every teammate, so whatever a teammate adds while trying the app shows on the live site at once. Until that database exists, development uses a local one.

## 7. API

Every path starts with `/api/v1`. Answers are JSON. An error is `{status, title, detail}`, and the app shows the `detail`. Swagger, at `/swagger`, lists every endpoint and can call them.

| Area | Who | Endpoints |
|---|---|---|
| Login | Everyone | `POST /auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/change-password` |
| Accounts | Leader | `GET /users`, `POST /users`; `POST /users/{id}/disable`, `/enable`, `/reset-password` |
| Customers | Leader | `GET /customers?search=`, `GET /customers/by-phone?phone=`, `POST /customers`, `PUT /customers/{id}`, `DELETE /customers/{id}` |
| Orders | Leader | `GET /orders?date=&status=&riderId=`, `GET /orders/open`, `GET /orders/quote?placeId=`, `POST /orders`, `PUT /orders/{id}`, `DELETE /orders/{id}`, `POST /orders/assign`, `POST /orders/{id}/cancel`, `POST /orders/{id}/undeliver`, `PUT /orders/{id}/amount` |
| Rider | Rider | `GET /my/trip`, `POST /my/trip` (start), `POST /my/orders/{id}/deliver`, `POST /my/orders/{id}/not-delivered`, `GET /my/history` |
| Map | Both / leader | `GET /map` (both); `GET /map/route?from=&to=` (leader) |
| Reports | Leader | `GET /reports/today`, `GET /reports/riders?from=&to=&placeId=`, `GET /reports/daily-sales?from=&to=&riderId=&placeId=` |

Status codes: 400 wrong input, 401 not logged in, 403 not allowed, 404 not found, 409 not possible now (for example, the order is in the wrong state).

## 8. Non-functional requirements

### NFR1 — Security

- Identity stores passwords as salted hashes, never as text.
- The access token lasts 15 minutes and lives only in the page's memory. The refresh token sits in an HttpOnly cookie that page scripts cannot read, and the database keeps only its SHA-256 hash. Each refresh token works once and is replaced on every use.
- Every endpoint checks the user's role. A rider gets "not found" for another rider's order, so nothing leaks.
- Secrets (the database connection string, the token signing key, the first leader's password) are never in the code or on GitHub. Each teammate keeps them in .NET user secrets, and online the deploy script writes them on the server.
- Limiting repeated login attempts is not built yet. Recommended before going live; the owner decides.

### NFR2 — The money is safe

- A prepaid order always stores 0 collected.
- A money move (deliver, not delivered, cancel, undo delivered, fix amount, assign) is checked against the order's current state, and a move that no longer fits is refused with 409. An order that is already with a rider cannot be assigned again, and a second Fix amount replaces the first. The version stamp only catches saves that clash in the same instant. Editing an order's details from two screens opened at different times is not caught: the last save wins (section 6).
- A refused request changes nothing, and assigning is all or nothing.

### NFR3 — Clear input rules

The server checks every input, and the forms check the same rules before sending.

| Field | Rule |
|---|---|
| Name | 2 to 60 characters |
| Email | A valid address, at most 100 characters |
| Mobile | 7 to 15 digits, after removing spaces, dashes and a leading `+` |
| Address | 3 to 200 characters |
| Description | 1 to 200 characters |
| Price | Whole EGP, 0 to 100,000 |
| Delivery fee | Whole EGP, 0 to 10,000 |
| Amount collected | Whole EGP, 0 to 200,000 |
| Reason for "Not delivered" | 3 to 200 characters |
| Dates | `YYYY-MM-DD`; a range has at most 366 days |

### NFR4 — Egypt's time

Days and reports follow Cairo time, summer time included, whatever the server's own clock is.

### NFR5 — Phone first

The rider's pages are designed for a phone screen. The leader's pages are designed for a computer and still work on a phone. The interface is in English.

## 9. Testing

| Check | How to run it | What it covers |
|---|---|---|
| API check | `backend/Tests/api-check.ps1`, against a running server | The money and security paths end to end: accounts, the forced password change, orders, assigning, the trip, delivering, the reports, the leader's fixes, refresh tokens |
| Frontend tests | `npm test` in `frontend/` (32 tests; `npm run check` runs them with the format, lint and type checks) | Keeping the user logged in, the form rules, the map's areas and routes, money and day formatting, the new-order detection |
| In the browser | By hand, locally and then online | One leader and two riders go through a full day, including adding Wassal to a phone's home screen |

## 10. Out of scope

- Push notifications, offline use, and the riders' live location.
- Handing the cash over to the shop and settling it: the leader sees each rider's total only.
- An item catalogue: an order is a description and a price.
- An app for customers, sign-up, and any mail, including "forgot password": the leader sets a new one.
- More than one shop, and more than one rider per order.
- An Arabic interface, real coordinates and real road lengths.

## 11. Code map

The project splits into five areas, one per team member or pair. Backend paths are inside `backend/`, frontend paths inside `frontend/src/`.

| Area | Files | Be ready to explain |
|---|---|---|
| Map and trip | `Algorithms/Graph.cs`, `Algorithms/TripPlanner.cs`, `Services/CityMap.cs`, `Data/MapData.cs`, `Controllers/MapController.cs` | The adjacency list, Dijkstra and Prim with a priority queue, the trip method and why it is at most twice the best |
| Orders and customers | `Models/Order.cs` (the order rules), `Models/Customer.cs`, `Dtos/OrderView.cs`, `Controllers/OrdersController.cs`, `Controllers/CustomersController.cs`, `Controllers/MyController.cs` | The four states and each move, the fee, why assigning is all or nothing, how a trip is saved and shown |
| Accounts and security | `Program.cs`, `Models/AppUser.cs`, `Services/TokenService.cs`, `Controllers/AuthController.cs`, `Controllers/UsersController.cs`, `Common/AppError.cs`, `Common/Input.cs` | Logging in, the access and refresh tokens, the forced password change, roles, errors and input rules |
| Data and reports | `Models/`, `Data/AppDbContext.cs`, `Data/DbSeeder.cs`, `Data/Migrations/`, `Common/EgyptTime.cs`, `Controllers/ReportsController.cs` | The tables (one class per table in `Models/`, their database rules in `Data/AppDbContext.cs`), the migration, the first-start data, Egypt's days, how the reports add up |
| Frontend | `lib/api.ts`, `lib/auth.tsx`, `components/app/city-map.tsx`, `pages/rider/`, `pages/leader/` | The pages, how the app keeps the user logged in, how the map is drawn |

## 12. Running it

You need the .NET 10 SDK, Node.js, and a SQL Server database: a local one, or the connection string Seif sends to each teammate himself. Never put the connection string, a key or a password in a file in the project.

Once, in `backend/` (`<...>` marks a value you choose or receive):

```
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "<the string from Seif, or your local one>"
dotnet user-secrets set "Jwt:Key" "<any 32 or more random characters>"
dotnet user-secrets set "FirstLeader:Name" "<name>"
dotnet user-secrets set "FirstLeader:Email" "<email>"
dotnet user-secrets set "FirstLeader:Password" "<password>"
```

The three `FirstLeader` values are only used the first time the app starts on a database that has no leader. A new local database also needs its tables once. This needs `dotnet tool install --global dotnet-ef` once on the machine, then run `dotnet ef database update --project backend` from the project root.

| Command | Folder | What it does |
|---|---|---|
| `dotnet run --project backend`, or `dotnet run` | project root, or `backend/` | Starts the API on `http://localhost:5250` in the Development environment (`launchSettings.json`), with Swagger at `/swagger` |
| `npm install`, then `npm run dev` | `frontend/` | Starts the app on `http://localhost:5174`, which sends `/api` to the API on 5250 |
| `npm run check` | `frontend/` | Formats, lints, checks the types and runs the 33 tests |
| `npm run build` | `frontend/` | Checks the types and builds the app into `frontend/dist` |
| `deploy/deploy.ps1 -BuildOnly` | the project root | Builds the API and the app into `%TEMP%\wassal-site` and stops. Try it with `dotnet Wassal.dll` inside that folder (set `ASPNETCORE_ENVIRONMENT` to `Development` to read your user secrets) |
| `deploy/deploy.ps1` | the project root | Builds everything and publishes it to MonsterASP (Seif only: it needs the site's password files). Not run yet: the hosting account does not exist |
