namespace Wassal.Data;

/// <summary>
/// The city map: 15 areas and 22 roads. The distances are rough made-up numbers,
/// not measured from a real map. Place 0 is the shop: every delivery starts there.
/// Used by the database seeder and by the self-test.
/// </summary>
public static class MapData
{
    public const int Shop = 0;

    public static readonly string[] Places =
    {
        "Shop", "El Dahar", "Sakkala", "El Kawther", "El Mamsha",
        "Hurghada University", "Airport", "El Ahyaa", "El Gouna", "Mubarak 6",
        "Marina", "Senzo Mall", "Sahl Hasheesh", "Makadi", "El Helal",
    };

    public static readonly Edge[] Roads = Build(new (string from, string to, int km)[]
    {
        ("Shop", "El Dahar", 3), ("Shop", "El Helal", 4), ("Shop", "El Ahyaa", 8),
        ("El Dahar", "Sakkala", 4), ("El Dahar", "El Helal", 2), ("El Dahar", "El Ahyaa", 9),
        ("El Ahyaa", "El Gouna", 14), ("El Helal", "Sakkala", 3), ("Sakkala", "Marina", 1),
        ("Sakkala", "El Kawther", 4), ("Marina", "El Kawther", 5), ("El Kawther", "El Mamsha", 3),
        ("El Kawther", "Airport", 4), ("El Kawther", "Mubarak 6", 3), ("Mubarak 6", "Airport", 5),
        ("Mubarak 6", "Hurghada University", 4), ("Hurghada University", "Airport", 6),
        ("El Mamsha", "Senzo Mall", 6), ("Airport", "Senzo Mall", 7),
        ("Hurghada University", "Senzo Mall", 8), ("Senzo Mall", "Sahl Hasheesh", 9),
        ("Sahl Hasheesh", "Makadi", 12),
    });

    public static Graph BuildGraph()
    {
        var graph = new Graph(Places);
        foreach (Edge road in Roads) graph.AddRoad(road.From, road.To, road.Km);
        return graph;
    }

    private static Edge[] Build((string from, string to, int km)[] roads) =>
        roads.Select(r => new Edge(Array.IndexOf(Places, r.from), Array.IndexOf(Places, r.to), r.km)).ToArray();
}
