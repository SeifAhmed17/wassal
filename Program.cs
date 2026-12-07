namespace HurghadaDelivery;

/// <summary>
/// Hurghada Delivery: the console menu. All the data lives in our own structures
/// while the program runs; the database only stores it between runs.
/// </summary>
public static class Program
{
    private const int Warehouse = 0; // place 0: every delivery starts here

    private static Database db = null!;
    private static Graph map = null!;
    private static readonly AvlTree customersByName = new();
    private static readonly HashTable<int, Customer> customersById = new(11);
    private static readonly HashTable<int, Order> ordersById = new(11);
    private static readonly HashTable<string, int> placeByName = new(17);

    public static void Main(string[] args)
    {
        if (args.Contains("--test"))
        {
            SelfTest.Run();
            return;
        }

        string path = Path.GetFullPath("delivery.db");
        using var database = new Database(path);
        db = database;
        LoadEverything();
        Console.WriteLine("Database: " + path);

        try
        {
            MainMenu();
        }
        catch (EndOfStreamException)
        {
            // input ended (Ctrl+Z, or the answers came from a file)
        }
    }

    // ---------- startup ----------

    /// <summary>Reads every table once and builds the graph, the tree and the hash tables.</summary>
    private static void LoadEverything()
    {
        map = new Graph(db.LoadPlaces());
        for (int i = 0; i < map.Order; i++) placeByName.Put(map.Names[i].ToLower(), i);
        foreach (Edge road in db.LoadRoads()) map.AddRoad(road.From, road.To, road.Km);

        foreach (Customer customer in db.LoadCustomers()) Remember(customer);
        foreach (Order order in db.LoadOrders()) ordersById.Put(order.Id, order);

        if (customersByName.Count == 0) AddDemoData();
    }

    private static void Remember(Customer customer)
    {
        customersByName.Insert(customer);
        customersById.Put(customer.Id, customer);
    }

    /// <summary>First run only, so the menus have something to show. Phone numbers are fake.</summary>
    private static void AddDemoData()
    {
        (string name, string place, int price)[] demo =
        {
            ("Ahmed Hassan", "El Dahar", 120), ("Mona Ali", "Sakkala", 85),
            ("Youssef Adel", "El Gouna", 300), ("Sara Mahmoud", "Hurghada University", 60),
            ("Karim Nabil", "Makadi", 450), ("Nour Ibrahim", "El Mamsha", 150),
            ("Hana Samir", "Senzo Mall", 210),
        };
        for (int i = 0; i < demo.Length; i++)
        {
            placeByName.TryGet(demo[i].place.ToLower(), out int placeId);
            Customer customer = AddCustomer(demo[i].name, "0100000000" + i, placeId)!;
            AddOrder(customer, placeId, demo[i].price);
        }
    }

    // ---------- the two write operations: database + structure together ----------

    private static Customer? AddCustomer(string name, string phone, int placeId)
    {
        if (customersByName.Search(name) != null) return null; // names are the tree's key
        Customer customer = db.AddCustomer(name, phone, placeId);
        Remember(customer);
        return customer;
    }

    private static Order? AddOrder(Customer customer, int placeId, int price)
    {
        int distance = map.ShortestPaths(Warehouse).dist[placeId];
        if (!Graph.Reachable(distance)) return null;
        Order order = db.AddOrder(customer.Id, placeId, price, distance);
        ordersById.Put(order.Id, order);
        return order;
    }

    // ---------- menus ----------

    private static void MainMenu()
    {
        while (true)
        {
            Console.WriteLine();
            Console.WriteLine("===== Hurghada Delivery =====");
            Console.WriteLine("1. Map (places, roads, density)");
            Console.WriteLine("2. Shortest route");
            Console.WriteLine("3. Cheapest network (MST)");
            Console.WriteLine("4. Customers");
            Console.WriteLine("5. Orders");
            Console.WriteLine("6. Reports (sorted orders)");
            Console.WriteLine("0. Exit");

            switch (Ask("Choose: "))
            {
                case "1": ShowMap(); break;
                case "2": ShowShortestRoute(); break;
                case "3": ShowCheapestNetwork(); break;
                case "4": CustomersMenu(); break;
                case "5": OrdersMenu(); break;
                case "6": ShowReport(); break;
                case "0": return;
                default: Console.WriteLine("Please choose a number from the menu."); break;
            }
        }
    }

    private static void ShowMap()
    {
        Console.WriteLine();
        Console.WriteLine("Places:");
        for (int i = 0; i < map.Order; i++) Console.WriteLine($"  {i,2}. {map.Names[i]}");

        Console.WriteLine("Roads:");
        foreach (Edge road in map.Edges()) Console.WriteLine("  " + Describe(road));

        Console.WriteLine($"Order |V| = {map.Order}, Size |E| = {map.Size}, Max edges = {map.MaxEdges}");
        Console.WriteLine($"Density = {map.Size} / {map.MaxEdges} = {map.Density:0.00}  ->  {map.DensityKind} graph");
    }

    private static void ShowShortestRoute()
    {
        int from = AskPlace("From: ");
        if (from == -1) return;
        int to = AskPlace("To: ");
        if (to == -1) return;

        var (dist, prev) = map.ShortestPaths(from);
        if (!Graph.Reachable(dist[to]))
        {
            Console.WriteLine("There is no route between these two places.");
            return;
        }
        Console.WriteLine("Route: " + string.Join(" -> ", Graph.Route(prev, to).Select(p => map.Names[p])));
        Console.WriteLine($"Distance: {dist[to]} km");
    }

    private static void ShowCheapestNetwork()
    {
        Console.WriteLine();
        Console.WriteLine("The fewest km of road that still connect every place.");
        PrintTree("Prim (starting from the warehouse)", map.Prim(Warehouse));
        PrintTree("Kruskal", map.Kruskal());
    }

    private static void PrintTree(string title, List<Edge> tree)
    {
        Console.WriteLine();
        Console.WriteLine(title + ":");
        foreach (Edge road in tree) Console.WriteLine("  " + Describe(road));
        Console.WriteLine($"  {tree.Count} roads, total {tree.Sum(road => road.Km)} km");
    }

    private static void CustomersMenu()
    {
        Console.WriteLine();
        Console.WriteLine("1. Add customer   2. Search by name   3. List A to Z   4. Tree info");
        switch (Ask("Choose: "))
        {
            case "1":
                string name = Ask("Name: ");
                if (name == "") { Console.WriteLine("The name cannot be empty."); return; }
                string phone = Ask("Phone: ");
                int place = AskPlace("Place: ");
                if (place == -1) return;
                Customer? added = AddCustomer(name, phone, place);
                Console.WriteLine(added == null
                    ? "A customer with this name already exists."
                    : $"Added customer #{added.Id}.");
                break;

            case "2":
                Customer? found = customersByName.Search(Ask("Name: "));
                Console.WriteLine(found == null ? "No customer with this name." : Describe(found));
                break;

            case "3":
                foreach (Customer customer in customersByName.InOrder()) Console.WriteLine(Describe(customer));
                break;

            case "4":
                Console.WriteLine($"Customers: {customersByName.Count}");
                Console.WriteLine($"Tree height: {customersByName.Height}");
                Console.WriteLine($"Balanced: {customersByName.IsBalanced()}");
                Console.WriteLine($"First name alphabetically: {customersByName.Min()?.Name}");
                break;

            default: Console.WriteLine("Please choose a number from the menu."); break;
        }
    }

    private static void OrdersMenu()
    {
        Console.WriteLine();
        Console.WriteLine("1. New order   2. Find by order number   3. Show the hash table");
        switch (Ask("Choose: "))
        {
            case "1":
                Customer? customer = customersByName.Search(Ask("Customer name: "));
                if (customer == null) { Console.WriteLine("No customer with this name. Add the customer first."); return; }
                int place = AskPlace($"Deliver to (Enter = {map.Names[customer.PlaceId]}): ", customer.PlaceId);
                if (place == -1) return;
                if (!int.TryParse(Ask("Price (EGP): "), out int price) || price <= 0)
                {
                    Console.WriteLine("The price must be a whole number above zero.");
                    return;
                }
                Order? order = AddOrder(customer, place, price);
                Console.WriteLine(order == null
                    ? "The warehouse has no route to this place."
                    : $"Order #{order.Id} saved. Distance from the warehouse: {order.DistanceKm} km.");
                break;

            case "2":
                if (!int.TryParse(Ask("Order number: "), out int id)) { Console.WriteLine("That is not a number."); return; }
                if (ordersById.TryGet(id, out Order found))
                {
                    Console.WriteLine($"Found in slot {ordersById.SlotOf(id)}  ({id} % {ordersById.TableSize})");
                    PrintOrders(new[] { found });
                }
                else Console.WriteLine("No order with this number.");
                break;

            case "3":
                Console.WriteLine($"{ordersById.Count} orders in {ordersById.TableSize} slots, h(x) = x % {ordersById.TableSize}");
                for (int slot = 0; slot < ordersById.TableSize; slot++)
                    Console.WriteLine($"  [{slot,2}] " + string.Join(" -> ", ordersById.KeysInSlot(slot)));
                break;

            default: Console.WriteLine("Please choose a number from the menu."); break;
        }
    }

    private static void ShowReport()
    {
        Console.WriteLine();
        Console.WriteLine("Sort by:  1. Price   2. Distance");
        string key = Ask("Choose: ");
        if (key != "1" && key != "2") { Console.WriteLine("Please choose 1 or 2."); return; }

        Console.WriteLine("Algorithm:  1. Selection   2. Bubble   3. Insertion   4. Merge   5. Quick");
        if (!int.TryParse(Ask("Choose: "), out int algorithm) || algorithm < 1 || algorithm > 5)
        {
            Console.WriteLine("Please choose a number from 1 to 5.");
            return;
        }

        Order[] orders = ordersById.Values().ToArray();
        Comparison<Order> compare = key == "1"
            ? (a, b) => a.Price.CompareTo(b.Price)
            : (a, b) => a.DistanceKm.CompareTo(b.DistanceKm);
        Sorting.Sort(algorithm, orders, compare);

        PrintOrders(orders);
        Console.WriteLine($"{Sorting.Names[algorithm]} sort: {orders.Length} orders, {Sorting.Comparisons} comparisons");
    }

    // ---------- helpers ----------

    private static void PrintOrders(IEnumerable<Order> orders)
    {
        Console.WriteLine($"{"#",-5}{"Customer",-18}{"Deliver to",-22}{"Price",7}{"Km",6}");
        foreach (Order order in orders)
        {
            string customer = customersById.TryGet(order.CustomerId, out Customer c) ? c.Name : "?";
            Console.WriteLine($"{order.Id,-5}{customer,-18}{map.Names[order.PlaceId],-22}{order.Price,7}{order.DistanceKm,6}");
        }
    }

    private static string Describe(Edge road) => $"{map.Names[road.From]} - {map.Names[road.To]}: {road.Km} km";

    private static string Describe(Customer c) => $"#{c.Id}  {c.Name,-18}{c.Phone,-14}{map.Names[c.PlaceId]}";

    private static string Ask(string prompt)
    {
        Console.Write(prompt);
        return Console.ReadLine()?.Trim() ?? throw new EndOfStreamException();
    }

    /// <summary>Accepts a place name or its number. Returns -1 (after a message) when it is not on the map.</summary>
    private static int AskPlace(string prompt, int whenEmpty = -1)
    {
        string answer = Ask(prompt);
        if (answer == "" && whenEmpty != -1) return whenEmpty;
        if (int.TryParse(answer, out int number) && number >= 0 && number < map.Order) return number;
        if (placeByName.TryGet(answer.ToLower(), out int place)) return place;
        Console.WriteLine("Unknown place. Use option 1 in the main menu to see the names and numbers.");
        return -1;
    }
}
