namespace Wassal.Data;

/// <summary>
/// The city map: 15 areas and 21 roads. Place 0 is the shop: every delivery starts there.
/// Each length is the driving distance Google Maps gave on 2026-12-09 for its first (suggested)
/// route, rounded to whole km; the shop and El Dahar are 220 m apart, written as 1 km.
/// The exact points measured are in frontend/src/lib/map-layout.ts, where the map draws them; the
/// shop is Salta3 Burger. The seeder makes the database's roads match these on every start.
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
        ("Shop", "El Dahar", 1), ("Shop", "El Helal", 2), ("Shop", "El Ahyaa", 19),
        ("El Dahar", "Sakkala", 4), ("El Dahar", "El Helal", 3), ("El Dahar", "El Ahyaa", 19),
        ("El Ahyaa", "El Gouna", 14), ("El Helal", "Sakkala", 6), ("Sakkala", "Marina", 1),
        ("Sakkala", "El Kawther", 6), ("Marina", "El Kawther", 7), ("El Kawther", "El Mamsha", 1),
        ("El Kawther", "Airport", 5), ("El Kawther", "Mubarak 6", 6), ("Mubarak 6", "Airport", 7),
        ("El Ahyaa", "Hurghada University", 7), ("Hurghada University", "El Gouna", 18),
        ("El Mamsha", "Senzo Mall", 16), ("Airport", "Senzo Mall", 13), ("Senzo Mall", "Sahl Hasheesh", 12),
        ("Sahl Hasheesh", "Makadi", 15),
    });

    private static Edge[] Build((string from, string to, int km)[] roads) =>
        roads.Select(r => new Edge(Array.IndexOf(Places, r.from), Array.IndexOf(Places, r.to), r.km)).ToArray();
}
