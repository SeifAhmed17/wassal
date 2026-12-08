using Wassal.Data;

namespace Wassal;

/// <summary>Run with: dotnet run --project backend -- --test. Stops at the first check that fails.</summary>
public static class SelfTest
{
    public static void Run()
    {
        TestGraph();
        TestSeededMap();
        TestTripByHand();
        TestTripAgainstBruteForce();
        TestFee();
        TestOrderRules();
        TestEgyptTime();
        TestInput();
        Console.WriteLine("All checks passed.");
    }

    private static void Check(bool ok, string what)
    {
        if (!ok) throw new Exception("FAILED: " + what);
        Console.WriteLine("ok  " + what);
    }

    /// <summary>True when the action throws an AppError with this status code.</summary>
    private static bool Fails(Action action, int status)
    {
        try { action(); return false; }
        catch (AppError error) { return error.Status == status; }
    }

    /// <summary>True when the action runs without throwing.</summary>
    private static bool Passes(Action action)
    {
        try { action(); return true; }
        catch (AppError) { return false; }
    }

    private static void TestFee()
    {
        var city = new CityMap(MapData.BuildGraph(), baseFee: 15, feePerKm: 2);
        Check(city.Quote(13) == (41, 97), "fee to Makadi: 41 km, 15 + 2 x 41 = 97 EGP");
        Check(city.Quote(MapData.Shop) == (0, 15), "fee in the shop's own area: 0 km, 15 EGP");
        Check(Fails(() => city.Quote(15), 400) && Fails(() => city.Quote(-1), 400), "an unknown area is refused with 400");
    }

    private static void TestOrderRules()
    {
        var now = new DateTime(2026, 12, 7, 10, 0, 0, DateTimeKind.Utc);
        Guid rider = Guid.NewGuid();
        var order = new Order { Id = 1, Price = 100, DeliveryFee = 20 };

        Check(order.Status == OrderStatus.New && order.Total == 120, "a new order is New, total = price + fee");
        Check(Fails(() => order.Deliver(120, now), 409), "a New order cannot be delivered");
        Check(Fails(() => order.SendBack("Not home"), 409), "a New order cannot be sent back");
        var fresh = new Order { Id = 3, Price = 10, DeliveryFee = 5 };
        Check(Passes(() => fresh.Cancel(now)) && fresh.Status == OrderStatus.Cancelled, "a New order can be cancelled");

        Check(Passes(order.CheckDeletable) && Passes(() => order.Edit(order.PlaceId, 0, "Street 1", "Edited", 100, 20, false)),
            "a New order may be edited and deleted");
        Check(Fails(order.Undeliver, 409) && Fails(() => order.FixAmount(1), 409), "a New order has no delivery to undo or fix");

        order.Assign(rider);
        Check(order.Status == OrderStatus.WithRider && order.RiderId == rider, "assigning gives the order to the rider");
        Check(Passes(order.CheckDeletable) && Fails(order.Undeliver, 409), "a WithRider order may be deleted, but has no delivery to undo");
        Guid rider2 = Guid.NewGuid();
        order.Assign(rider2);
        Check(order.RiderId == rider2, "a WithRider order may be given to another rider");
        order.Assign(rider);

        order.TripId = 5;
        order.TripStop = 2;
        order.SendBack("Customer not home");
        Check(order.Status == OrderStatus.New && order.RiderId == null && order.TripId == null && order.TripStop == null
              && order.NotDeliveredReason == "Customer not home",
            "sending back frees the order from the rider and the trip and keeps the reason");

        order.Assign(rider);
        Check(order.NotDeliveredReason == null, "assigning again clears the reason");

        order.TripId = 7;
        order.TripStop = 1;
        order.Edit(order.PlaceId, 0, "Street 2", "Edited", 100, 20, false);
        Check(order.TripId == 7 && order.Address == "Street 2", "editing in the same area keeps the order in its trip");
        order.Edit(13, 41, "Villa 9", "Edited", 100, 20, false);
        Check(order.TripId == null && order.PlaceId == 13 && order.DistanceKm == 41, "a new area takes the order out of its trip");

        order.Deliver(120, now);
        Check(order.Status == OrderStatus.Delivered && order.CollectedAmount == 120 && order.DeliveredAt == now,
            "delivering keeps the amount and the time");
        Check(Fails(() => order.Deliver(1, now), 409) && Fails(() => order.SendBack("x"), 409),
            "a delivered order cannot be delivered or sent back");
        Check(Fails(() => order.Cancel(now), 409) && Fails(() => order.Assign(rider), 409)
              && Fails(() => order.Edit(1, 3, "Street 1", "Edited", 10, 21, false), 409) && Fails(order.CheckDeletable, 409),
            "a delivered order cannot be cancelled, assigned, edited or deleted");

        order.FixAmount(110);
        Check(order.CollectedAmount == 110, "the leader can fix the amount of a delivered order");
        order.Undeliver();
        Check(order.Status == OrderStatus.WithRider && order.CollectedAmount == null && order.DeliveredAt == null && order.RiderId == rider,
            "undoing a delivery puts the order back with the same rider");
        Check(Fails(() => order.FixAmount(50), 409), "only a delivered order has an amount to fix");

        order.TripId = 9;
        order.Cancel(now);
        Check(order.Status == OrderStatus.Cancelled && order.CancelledAt == now && order.TripId == null,
            "cancelling stamps the time and takes the order out of the trip");
        Check(Fails(() => order.Edit(1, 3, "Street 1", "Edited", 10, 21, false), 409) && Fails(() => order.Assign(rider), 409),
            "a cancelled order cannot be edited or assigned");
        Check(Fails(() => order.Deliver(1, now), 409) && Fails(() => order.SendBack("x"), 409) && Fails(() => order.Cancel(now), 409)
              && Fails(order.Undeliver, 409) && Fails(() => order.FixAmount(1), 409),
            "a cancelled order cannot be delivered, sent back, cancelled again, undone or fixed");
        Check(Passes(order.CheckDeletable), "a cancelled order may be deleted");

        var prepaid = new Order { Id = 2, Price = 300, DeliveryFee = 30, Prepaid = true };
        prepaid.Assign(rider);
        prepaid.Deliver(330, now);
        Check(prepaid.CollectedAmount == 0, "a prepaid order stores 0 collected, whatever the rider typed");
        prepaid.FixAmount(50);
        Check(prepaid.CollectedAmount == 0, "a prepaid order stays at 0 when the leader fixes the amount");
    }

    private static void TestEgyptTime()
    {
        // Egypt is UTC+2 in winter.
        var lateEvening = new DateTime(2026, 12, 7, 21, 30, 0, DateTimeKind.Utc); // 23:30 in Cairo
        Check(EgyptTime.DayOf(lateEvening) == new DateOnly(2026, 12, 7), "23:30 Cairo time counts for that day");
        Check(EgyptTime.DayOf(lateEvening.AddHours(1)) == new DateOnly(2026, 12, 8), "00:30 Cairo time counts for the next day");

        var (from, to) = EgyptTime.UtcRange(new DateOnly(2026, 12, 7));
        Check(from == new DateTime(2026, 12, 6, 22, 0, 0) && to == new DateTime(2026, 12, 7, 22, 0, 0),
            "7 December in Cairo runs from 22:00 UTC on the 6th to 22:00 UTC on the 7th");

        // Summer time starts at midnight on the last Friday of April, so 00:00 does not exist that day.
        var (springFrom, springTo) = EgyptTime.UtcRange(new DateOnly(2026, 4, 24));
        Check(springTo > springFrom, "the day summer time starts still has a valid range");
    }

    private static void TestInput()
    {
        Check(Input.Phone("+20 100-123-4567") == "201001234567", "a phone loses spaces, dashes and the leading +");
        Check(Fails(() => Input.Phone("123"), 400) && Fails(() => Input.Phone("010abc12345"), 400), "a short or non-digit phone is refused");
        Check(Input.CleanPhone("abc") == "" && Input.CleanPhone("010 12") == "01012", "CleanPhone gives digits, or nothing");
        Check(Input.Text("  Mona  ", "Name", 2, 60) == "Mona" && Fails(() => Input.Text(" M ", "Name", 2, 60), 400), "text is trimmed and its length checked");
        Check(Fails(() => Input.Number(100_001, "Price", 0, 100_000), 400) && Input.Number(0, "Price", 0, 100_000) == 0, "numbers are checked against their range");
        Check(Input.Email(" rider@wassal.test ") == "rider@wassal.test" && Fails(() => Input.Email("rider"), 400), "emails are checked");
        Check(Input.Day(null, new DateOnly(2026, 1, 1)) == new DateOnly(2026, 1, 1) && Input.Day("2026-12-07", default) == new DateOnly(2026, 12, 7)
              && Fails(() => Input.Day("7/12/2026", default), 400), "days are YYYY-MM-DD, or the default when missing");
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

    private static void TestSeededMap()
    {
        Graph map = MapData.BuildGraph();
        Check(map.Order == 15 && map.Size == 22 && Math.Round(map.Density, 2) == 0.21 && map.DensityKind == "sparse",
            "seeded map: 15 areas, 22 roads, density 0.21, sparse");

        int[] fromShop = map.ShortestPaths(MapData.Shop).dist;
        Check(fromShop.All(Graph.Reachable) && fromShop[13] == 41,
            "seeded map: the shop reaches every area, Makadi is 41 km away");

        List<Edge> prim = map.Prim(MapData.Shop), kruskal = map.Kruskal();
        Check(prim.Count == 14 && kruskal.Count == 14 && prim.Sum(e => e.Km) == 76 && kruskal.Sum(e => e.Km) == 76,
            "seeded map: Prim and Kruskal both give 14 roads and 76 km");
    }

    private static void TestTripByHand()
    {
        // S=0, A=1, B=2, C=3. Roads S-A 2, A-B 2, B-C 3, S-C 5.
        // Prim from S takes S-A 2, A-B 2, B-C 3; the preorder walk is S, A, B, C.
        var g = new Graph(new[] { "S", "A", "B", "C" });
        g.AddRoad(0, 1, 2);
        g.AddRoad(1, 2, 2);
        g.AddRoad(2, 3, 3);
        g.AddRoad(0, 3, 5);

        TripPlan trip = TripPlanner.Plan(g, 0, new[] { 3, 1, 2, 1 });
        Check(trip.Stops.SequenceEqual(new[] { 1, 2, 3 }), "trip by hand: stops A, B, C (repeats count once)");
        Check(trip.TotalKm == 12 && trip.Legs.Count == 4, "trip by hand: 4 legs, 12 km");
        Check(trip.Legs[^1].Places.SequenceEqual(new[] { 3, 0 }), "trip by hand: the way back is C, S");
        Check(trip.Tree.Sum(e => e.Km) == 7, "trip by hand: the spanning tree of the stops is 7 km");
        Check(TripPlanner.Plan(g, 0, new[] { 0 }).Legs.Count == 0, "a trip to the shop's own area has no legs");
    }

    private static void TestTripAgainstBruteForce()
    {
        Graph map = MapData.BuildGraph();
        int[][] distance = Enumerable.Range(0, map.Order).Select(p => map.ShortestPaths(p).dist).ToArray();
        var random = new Random(7);

        for (int round = 0; round < 30; round++)
        {
            int count = random.Next(2, 7);
            List<int> places = Enumerable.Range(1, map.Order - 1).OrderBy(_ => random.Next()).Take(count).ToList();
            TripPlan trip = TripPlanner.Plan(map, MapData.Shop, places);
            int best = BestRoundTrip(distance, MapData.Shop, places);
            string where = $"trip round {round} (areas {string.Join(",", places)}): ";

            if (!trip.Stops.OrderBy(p => p).SequenceEqual(places.OrderBy(p => p)))
                throw new Exception("FAILED: " + where + "stops are not each area exactly once");
            if (trip.TotalKm < best || trip.TotalKm > 2 * best)
                throw new Exception("FAILED: " + where + $"{trip.TotalKm} km is outside best {best} to twice the best");
            if (!LegsConnect(trip, MapData.Shop))
                throw new Exception("FAILED: " + where + "legs do not connect");
        }
        Console.WriteLine("ok  trip on 30 random sets of 2 to 6 areas: every stop once, legs connect, between the best and twice the best");
    }

    /// <summary>Tries every order of the stops: the shortest possible round trip from the shop.</summary>
    private static int BestRoundTrip(int[][] distance, int shop, List<int> places)
    {
        int best = int.MaxValue;
        foreach (List<int> order in Permutations(places))
        {
            int km = 0, at = shop;
            foreach (int place in order)
            {
                km += distance[at][place];
                at = place;
            }
            best = Math.Min(best, km + distance[at][shop]);
        }
        return best;
    }

    private static IEnumerable<List<int>> Permutations(List<int> items)
    {
        if (items.Count == 0)
        {
            yield return new List<int>();
            yield break;
        }
        foreach (int first in items)
            foreach (List<int> rest in Permutations(items.Where(x => x != first).ToList()))
            {
                rest.Insert(0, first);
                yield return rest;
            }
    }

    private static bool LegsConnect(TripPlan trip, int shop)
    {
        List<TripLeg> legs = trip.Legs;
        bool ok = legs.Count == trip.Stops.Count + 1 && legs[0].From == shop && legs[^1].To == shop;
        for (int i = 0; i < legs.Count; i++)
        {
            ok &= legs[i].Places[0] == legs[i].From && legs[i].Places[^1] == legs[i].To;
            if (i + 1 < legs.Count) ok &= legs[i].To == legs[i + 1].From;
        }
        return ok && legs.Sum(l => l.Km) == trip.TotalKm;
    }
}
