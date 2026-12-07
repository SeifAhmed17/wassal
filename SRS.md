# Hurghada Delivery — Software Requirements Specification

Data Structures II project · Faculty of Computers and AI, Hurghada University · Version 1.0, 27 November 2026

## 1. Introduction

### 1.1 Purpose

This document describes what the Hurghada Delivery program does and how it is built, so that every team member can understand the whole project, explain any part of it, and know where to find it in the code.

### 1.2 What the program is

Hurghada Delivery is a small console program for a delivery company in Hurghada. The company has one warehouse, and every delivery starts from it. The program keeps a map of the city, a list of customers and a list of orders. It can find the shortest route between two places, register customers and orders, and print sorted reports.

The goal of the project is to use the data structures and algorithms of the course in one program where each of them has a real job.

### 1.3 Terms

| Term | Meaning in this project |
|---|---|
| Place | A location on the map, for example El Dahar or the Airport. There are 15. |
| Road | A direct connection between two places, with a length in km. There are 22. |
| Warehouse | Place number 0. Every delivery starts here. |
| Customer | A person with a name, a phone number and a home place. |
| Order | A delivery for one customer to one place, with a price in EGP and a distance in km. |

## 2. Overall description

- **Users:** one employee of the delivery company, working in a console window. There are no accounts and no passwords.
- **Interface:** a numbered text menu in English. The user types a number, then answers the questions.
- **Technology:** C# on .NET 10, with a SQLite database stored in one file, `delivery.db`.
- **First run:** the program creates the database and fills it with the map, 7 demo customers and 7 demo orders.

To run it, open a terminal in the project folder:

| Command | What it does |
|---|---|
| `dotnet run` | Starts the program |
| `dotnet run -- --test` | Runs the automatic checks (36 checks) |

## 3. Functional requirements

### FR1 — Show the map

The program lists all places with their numbers and all roads with their lengths. It then shows the order of the graph (number of places), its size (number of roads), the maximum possible number of roads, and the density, and says whether the graph is sparse or dense.

### FR2 — Shortest route

The user enters two places, by name or by number. The program prints the shortest route between them, place by place, and its total distance in km. If a place is not on the map, the program says so and returns to the menu.

### FR3 — Cheapest network

The program prints the smallest set of roads that still connects every place (a minimum spanning tree). It computes it twice, with Prim's algorithm and with Kruskal's algorithm, and prints both results with their total length so they can be compared.

### FR4 — Customers

- **Add:** the user enters a name, a phone number and a place. Two customers cannot have the same name.
- **Search:** the user enters a name and gets the customer's details. Upper and lower case do not matter.
- **List:** all customers are printed in alphabetical order.
- **Tree info:** the number of customers, the height of the tree, whether it is balanced, and the first name alphabetically.

### FR5 — Orders

- **New order:** the user enters the customer's name, the delivery place (the customer's home place by default) and the price. The program gives the order a number and computes the delivery distance as the shortest route from the warehouse.
- **Find:** the user enters an order number and gets the order, together with the hash table slot it was found in.
- **Show the hash table:** the program prints every slot and the order numbers chained in it.

### FR6 — Reports

The user chooses what to sort the orders by (price or distance) and which sorting algorithm to use. The program prints the sorted orders and the number of comparisons the algorithm made.

### FR7 — Saving

Everything the user adds is saved immediately. When the program is closed and opened again, all customers and orders are still there.

## 4. Data structures and algorithms

This is the centre of the project. Each structure was chosen because the feature needs it.

| Structure or algorithm | Holds or does | Why this one | Lecture | File |
|---|---|---|---|---|
| Graph (adjacency matrix) | Places and roads | A map is places connected by distances | 4, 6 | `Graph.cs` |
| Dijkstra | Shortest route (FR2) and delivery distance (FR5) | Finds the shortest path in a weighted graph | 4 | `Graph.cs` |
| Prim and Kruskal | Cheapest network (FR3) | Two ways to build a minimum spanning tree | 4 | `Graph.cs` |
| Density | Sparse or dense (FR1) | D = 2E / (V(V-1)) | 6 | `Graph.cs` |
| AVL tree | Customers, ordered by name (FR4) | Fast search by name, and an in-order traversal gives the alphabetical list without sorting | 1, 2 | `AvlTree.cs` |
| Hash table, separate chaining | Orders by order number (FR5) | Finds an order directly from its number | 5 | `HashTable.cs` |
| Hash table (same class) | Customers by number, and place name to place number | Direct lookup when printing orders and when the user types a place name | 5 | `HashTable.cs` |
| Selection, bubble, insertion, merge, quick sort | Reports (FR6) | Lets us compare the algorithms on the same data | 3 | `Sorting.cs` |

## 5. Database

The database only **stores** the data between runs. It never searches and never sorts: there is no `WHERE` and no `ORDER BY` in the project. This rule matters, because otherwise the database would do the work that our data structures are supposed to do.

- **At startup** the program reads every table completely and builds the graph, the AVL tree and the hash tables from them.
- **On every add** the program writes the new row to the database and inserts it into the structure, together.

| Table | Columns |
|---|---|
| `places` | `id`, `name` |
| `roads` | `id`, `from_place`, `to_place`, `km` |
| `customers` | `id`, `name`, `phone`, `place_id` |
| `orders` | `id`, `customer_id`, `place_id`, `price`, `distance_km` |

## 6. Non-functional requirements

- **NFR1 — Own implementations.** The graph, the tree, the hash table and the sorting algorithms are written by the team. The ready-made .NET collections (`Dictionary`, `SortedSet`, `Array.Sort`) are not used for them.
- **NFR2 — Wrong input never crashes the program.** An unknown place, an unknown customer, a price that is not a positive whole number or a wrong menu choice gives a clear message and returns to the menu.
- **NFR3 — Nothing is lost.** Data is written to the database at the moment it is added, not when the program closes.
- **NFR4 — Checked automatically.** `dotnet run -- --test` verifies every structure and algorithm against results worked out by hand, including examples taken from the lectures.
- **NFR5 — Readable code.** One file per structure, with comments that explain the idea in the words used in the lectures.

## 7. Out of scope

These were left out on purpose to keep the project small.

- Deleting or editing customers and orders.
- A graphical interface, and Arabic text in the console.
- Adding places or roads from the menu. The map is fixed in `Database.cs`.
- Real distances. The road lengths are approximate numbers chosen by the team.
- Counting sort, and the open-addressing methods of hashing (linear probing, quadratic probing, double hashing).
- Growing the hash table. It has 11 slots, so collisions appear from the 12th order.

## 8. Code map

The project splits naturally into four areas, one per team member or pair.

| Area | Files | What to be ready to explain |
|---|---|---|
| Map | `Graph.cs` | The adjacency matrix, Dijkstra round by round, Prim against Kruskal, the density formula |
| Customers | `AvlTree.cs` | BST insert and search, the balance factor, the four rotations (LL, LR, RR, RL) |
| Orders and reports | `HashTable.cs`, `Sorting.cs` | The hash function, how chaining handles a collision, how each sort works and its cost |
| Storage and menu | `Database.cs`, `Program.cs`, `Models.cs` | The four tables, loading at startup, why the database does no searching or sorting |

`SelfTest.cs` contains the automatic checks and is a good place to see small, worked examples of every structure.
