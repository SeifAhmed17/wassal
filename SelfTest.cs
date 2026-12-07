namespace HurghadaDelivery;

/// <summary>Run with: dotnet run -- --test. Stops at the first check that fails.</summary>
public static class SelfTest
{
    public static void Run()
    {
        TestAvl();
        TestHashTable();
        TestSorting();
        TestGraph();
        TestDatabase();
        Console.WriteLine("All checks passed.");
    }

    private static void Check(bool ok, string what)
    {
        if (!ok) throw new Exception("FAILED: " + what);
        Console.WriteLine("ok  " + what);
    }

    private static void TestAvl()
    {
        // Names inserted already sorted: a plain BST would become a 100-level chain.
        var tree = new AvlTree();
        for (int i = 0; i < 100; i++) tree.Insert(new Customer(i, $"name{i:000}", "", 0));

        Check(tree.Count == 100, "AVL holds all 100 customers");
        Check(tree.IsBalanced(), "AVL stays balanced after sorted inserts");
        Check(tree.Height <= 8, $"AVL height is {tree.Height}, not 100");
        Check(tree.Search("NAME042")?.Id == 42, "AVL search finds a name, ignoring upper/lower case");
        Check(tree.Search("nobody") == null, "AVL search returns nothing for a missing name");
        Check(!tree.Insert(new Customer(999, "name042", "", 0)) && tree.Count == 100, "AVL refuses a duplicate name");
        Check(tree.Min()?.Name == "name000", "AVL min is the first name");

        // Each of the four rotation cases, on three names.
        foreach (string order in new[] { "cba", "abc", "cab", "acb" })
        {
            var small = new AvlTree();
            foreach (char c in order) small.Insert(new Customer(c, c.ToString(), "", 0));
            Check(small.Height == 2 && string.Concat(small.InOrder().Select(x => x.Name)) == "abc",
                $"AVL rotation case for insert order {order}");
        }
    }

    private static void TestHashTable()
    {
        var numbers = new HashTable<int, string>(11);
        for (int i = 1; i <= 100; i++) numbers.Put(i, "order" + i);
        bool allFound = true;
        for (int i = 1; i <= 100; i++) allFound &= numbers.TryGet(i, out string v) && v == "order" + i;

        Check(numbers.Count == 100 && allFound, "hash table finds all 100 keys despite collisions in 11 slots");
        Check(numbers.SlotOf(89) == 89 % 11, "hash table slot is key % table size");
        Check(numbers.KeysInSlot(1).Count > 1, "colliding keys are chained in the same slot");
        Check(!numbers.TryGet(500, out _), "hash table reports a missing key");
        numbers.Put(7, "changed");
        Check(numbers.Count == 100 && numbers.TryGet(7, out string seven) && seven == "changed", "Put replaces an existing key");
        Check(numbers.Values().Count == 100, "Values returns every item");

        var places = new HashTable<string, int>(17);
        places.Put("el dahar", 1);
        places.Put("sakkala", 2);
        Check(places.TryGet("sakkala", out int id) && id == 2 && !places.TryGet("cairo", out _), "hash table works with text keys");
    }

    private static void TestSorting()
    {
        var random = new Random(1);
        for (int algorithm = 1; algorithm <= 5; algorithm++)
        {
            bool ok = true;
            foreach (int length in new[] { 0, 1, 2, 7, 200 })
            {
                int[] items = Enumerable.Range(0, length).Select(_ => random.Next(50)).ToArray();
                int[] expected = items.ToArray();
                Array.Sort(expected);
                Sorting.Sort(algorithm, items, (a, b) => a.CompareTo(b));
                ok &= items.SequenceEqual(expected);
            }
            Check(ok, Sorting.Names[algorithm] + " sort gives the same result as the built-in sort");
        }

        int[] example = { 5, 2, 8, 1 }; // the running example from lecture 3
        Sorting.Sort(Sorting.Selection, example, (a, b) => a.CompareTo(b));
        Check(Sorting.Comparisons == 6, "selection sort on [5, 2, 8, 1] makes 6 comparisons");
    }

    private static void TestGraph()
    {
        // A small map worked out by hand: A=0, B=1, C=2, D=3.
        var g = new Graph(new[] { "A", "B", "C", "D" });
        g.AddRoad(0, 1, 4);
        g.AddRoad(0, 2, 1);
        g.AddRoad(2, 1, 2);
        g.AddRoad(1, 3, 5);
        g.AddRoad(2, 3, 8);

        var (dist, prev) = g.ShortestPaths(0);
        Check(dist.SequenceEqual(new[] { 0, 3, 1, 8 }), "Dijkstra distances from A are 0, 3, 1, 8");
        Check(Graph.Route(prev, 3).SequenceEqual(new[] { 0, 2, 1, 3 }), "Dijkstra route A to D goes A, C, B, D");
        Check(g.Prim(0).Sum(e => e.Km) == 8 && g.Prim(0).Count == 3, "Prim finds the 8 km spanning tree");
        Check(g.Kruskal().Sum(e => e.Km) == 8 && g.Kruskal().Count == 3, "Kruskal finds the 8 km spanning tree");

        // The example from lecture 6: a star with 5 vertices and 4 edges.
        var star = new Graph(new[] { "1", "2", "3", "4", "5" });
        for (int i = 1; i < 5; i++) star.AddRoad(0, i, 1);
        Check(star.Order == 5 && star.Size == 4 && star.MaxEdges == 10, "lecture 6 example: order 5, size 4, max edges 10");
        Check(Math.Abs(star.Density - 0.4) < 1e-9 && star.DensityKind == "sparse", "lecture 6 example: density 2/5, sparse");

        var island = new Graph(new[] { "A", "B", "C" });
        island.AddRoad(0, 1, 1);
        Check(!Graph.Reachable(island.ShortestPaths(0).dist[2]), "a place with no roads is reported as unreachable");
    }

    private static void TestDatabase()
    {
        string path = Path.Combine(Path.GetTempPath(), "delivery-selftest-" + Guid.NewGuid().ToString("N") + ".db");
        try
        {
            using (var db = new Database(path))
            {
                Customer customer = db.AddCustomer("Test Customer", "0100", 3);
                db.AddOrder(customer.Id, 3, 250, 11);
            }

            using (var db = new Database(path)) // open it again, as a second run of the program would
            {
                string[] places = db.LoadPlaces();
                Check(places.Length == 15 && places[0] == "Warehouse", "database keeps the 15 seeded places, warehouse first");

                var map = new Graph(places);
                foreach (Edge road in db.LoadRoads()) map.AddRoad(road.From, road.To, road.Km);
                int[] dist = map.ShortestPaths(0).dist;
                Check(map.Size == 22 && dist.All(Graph.Reachable), "seeded map has 22 roads and the warehouse reaches every place");
                Check(map.Prim(0).Sum(e => e.Km) == map.Kruskal().Sum(e => e.Km) && map.Prim(0).Count == 14,
                    "Prim and Kruskal agree on the seeded map");

                List<Customer> customers = db.LoadCustomers();
                List<Order> orders = db.LoadOrders();
                Check(customers.Count == 1 && customers[0].Name == "Test Customer" && customers[0].PlaceId == 3,
                    "a saved customer is still there after reopening the database");
                Check(orders.Count == 1 && orders[0].CustomerId == customers[0].Id && orders[0].Price == 250 && orders[0].DistanceKm == 11,
                    "a saved order is still there after reopening the database");
            }
        }
        finally
        {
            File.Delete(path);
        }
    }
}
