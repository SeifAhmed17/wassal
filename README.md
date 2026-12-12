# Wassal (وصّل)

A delivery web app for a shop in Hurghada, built as the Data Structures II course project. The leader takes orders and hands them to riders; each rider delivers from a phone. The city is a graph: Dijkstra prices each order by its distance from the shop, and a rider's stops are ordered by walking Prim's spanning tree in preorder.

Live at https://wassal.tryasp.net/. The API document (Swagger, every endpoint, with a login button) is at https://wassal.tryasp.net/swagger.

The full description is the SRS: [docs/SRS.md](docs/SRS.md) (also as [PDF](docs/SRS.pdf)). Where the project stands: [PROGRESS.md](PROGRESS.md).

## Screenshots

The leader's day, the Hurghada map, and the rider's trip on a phone.

![The leader's day](frontend/public/screenshots/leader-today.png)

![The Hurghada map](frontend/public/screenshots/map.png)

<img src="frontend/public/screenshots/rider-trip.png" alt="The rider's trip on a phone" width="330" />

### A short GIF

A 15–20 second recording of the leader assigning an order and the rider delivering it would sit
here. Record it, save it as `frontend/public/screenshots/trip.gif`, and uncomment the line:

<!-- ![Assigning an order and delivering it](frontend/public/screenshots/trip.gif) -->

## Folder map

```
backend/                  The API: ASP.NET Core on .NET 10, SQL Server, EF Core
  Algorithms/             Graph.cs (Dijkstra, Prim), TripPlanner.cs (the rider's trip)
  Controllers/            Auth, Users, Map, Customers, Orders, My (the rider's own), Reports
  Models/                 One class per table; Order.cs holds the order rules
  Data/                   AppDbContext (tables, lengths, indexes), the first-start data (DbSeeder, MapData)
    Migrations/
  Services/               CityMap (the map kept in memory, the fee), TokenService (login tokens)
  Common/                 Errors, input rules, Cairo time
  Dtos/                   OrderView: how an order is sent to the app
  Tests/                  api-check.ps1 (end to end, local only)
  Program.cs              Startup
frontend/                 The app: React 19, TypeScript, Tailwind, built with Vite
  src/pages/              Login and password pages
    rider/                The rider's pages, for the phone
    leader/               The leader's pages
  src/components/app/     The shell and menu, dialogs, tables, the city map
  src/components/ui/      Base UI pieces (buttons, inputs)
  src/lib/                API client, login state, form rules, queries, map layout
  src/test/               Test setup (the tests sit next to the code they check)
  public/                 Icons and the manifest, so riders can add the app to the home screen
deploy/                   deploy.ps1: builds both and publishes to MonsterASP
docs/
  SRS.md, SRS.pdf         The requirements document: start here
  srs/                    Its diagrams and the script that makes the PDF
PROGRESS.md               What is done, what is left, what is blocked
```

## Running it

The one-time setup (the .NET user secrets, the database) is in [docs/SRS.md, section 12](docs/SRS.md#12-running-it). After that:

- In Visual Studio 2026: open `Wassal.slnx` and press F5 for the API.
- `dotnet run --project backend`: the API on http://localhost:5250, with Swagger at `/swagger`.
- `npm install`, then `npm run dev`, in `frontend/`: the app on http://localhost:5174. Vite proxies `/api` to the live API at https://wassal.tryasp.net by default. This uses the shared live database; set `VITE_API_PROXY_TARGET=http://localhost:5250` to use a local backend instead.
- `npm run check` in `frontend/`: the checks.

Connection strings, keys and passwords never go in a file in the repo.
