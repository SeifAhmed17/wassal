using Microsoft.Data.Sqlite;

namespace HurghadaDelivery;

/// <summary>
/// SQLite storage. The database only keeps the data between runs: every table is
/// read whole at startup and written on each add. There is no WHERE and no ORDER BY
/// anywhere, because searching and sorting are the job of our own data structures.
/// </summary>
public sealed class Database : IDisposable
{
    private readonly SqliteConnection connection;

    public Database(string path)
    {
        SQLitePCL.Batteries_V2.Init();
        var settings = new SqliteConnectionStringBuilder { DataSource = path, Pooling = false };
        connection = new SqliteConnection(settings.ToString());
        connection.Open();

        Run("CREATE TABLE IF NOT EXISTS places (id INTEGER PRIMARY KEY, name TEXT NOT NULL)");
        Run("CREATE TABLE IF NOT EXISTS roads (id INTEGER PRIMARY KEY AUTOINCREMENT, from_place INTEGER NOT NULL, to_place INTEGER NOT NULL, km INTEGER NOT NULL)");
        Run("CREATE TABLE IF NOT EXISTS customers (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, phone TEXT NOT NULL, place_id INTEGER NOT NULL)");
        Run("CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY AUTOINCREMENT, customer_id INTEGER NOT NULL, place_id INTEGER NOT NULL, price INTEGER NOT NULL, distance_km INTEGER NOT NULL)");

        if (Count("places") == 0) SeedMap();
    }

    public void Dispose() => connection.Dispose();

    /// <summary>Place names, where the index in the array is the place number.</summary>
    public string[] LoadPlaces()
    {
        var names = new string[Count("places")];
        using var reader = Query("SELECT id, name FROM places");
        while (reader.Read()) names[reader.GetInt32(0)] = reader.GetString(1);
        return names;
    }

    public List<Edge> LoadRoads()
    {
        var roads = new List<Edge>();
        using var reader = Query("SELECT from_place, to_place, km FROM roads");
        while (reader.Read()) roads.Add(new Edge(reader.GetInt32(0), reader.GetInt32(1), reader.GetInt32(2)));
        return roads;
    }

    public List<Customer> LoadCustomers()
    {
        var customers = new List<Customer>();
        using var reader = Query("SELECT id, name, phone, place_id FROM customers");
        while (reader.Read())
            customers.Add(new Customer(reader.GetInt32(0), reader.GetString(1), reader.GetString(2), reader.GetInt32(3)));
        return customers;
    }

    public List<Order> LoadOrders()
    {
        var orders = new List<Order>();
        using var reader = Query("SELECT id, customer_id, place_id, price, distance_km FROM orders");
        while (reader.Read())
            orders.Add(new Order(reader.GetInt32(0), reader.GetInt32(1), reader.GetInt32(2), reader.GetInt32(3), reader.GetInt32(4)));
        return orders;
    }

    public Customer AddCustomer(string name, string phone, int placeId)
    {
        Run("INSERT INTO customers (name, phone, place_id) VALUES ($a, $b, $c)", name, phone, placeId);
        return new Customer(LastId(), name, phone, placeId);
    }

    public Order AddOrder(int customerId, int placeId, int price, int distanceKm)
    {
        Run("INSERT INTO orders (customer_id, place_id, price, distance_km) VALUES ($a, $b, $c, $d)",
            customerId, placeId, price, distanceKm);
        return new Order(LastId(), customerId, placeId, price, distanceKm);
    }

    // Values always go in as parameters ($a, $b, ...), never glued into the SQL text.
    private SqliteCommand Command(string sql, params object[] values)
    {
        SqliteCommand command = connection.CreateCommand();
        command.CommandText = sql;
        for (int i = 0; i < values.Length; i++)
            command.Parameters.AddWithValue("$" + (char)('a' + i), values[i]);
        return command;
    }

    private void Run(string sql, params object[] values)
    {
        using SqliteCommand command = Command(sql, values);
        command.ExecuteNonQuery();
    }

    // No "using" on the command here: disposing a command also closes its reader.
    private SqliteDataReader Query(string sql) => Command(sql).ExecuteReader();

    private int Count(string table)
    {
        using SqliteCommand command = Command("SELECT COUNT(*) FROM " + table);
        return Convert.ToInt32(command.ExecuteScalar());
    }

    private int LastId()
    {
        using SqliteCommand command = Command("SELECT last_insert_rowid()");
        return Convert.ToInt32(command.ExecuteScalar());
    }

    /// <summary>
    /// First run only: the places and the roads between them.
    /// The distances are rough made-up numbers, not measured from a real map.
    /// Place 0 must stay the warehouse, deliveries start from it.
    /// </summary>
    private void SeedMap()
    {
        string[] places =
        {
            "Warehouse", "El Dahar", "Sakkala", "El Kawther", "El Mamsha",
            "Hurghada University", "Airport", "El Ahyaa", "El Gouna", "Mubarak 6",
            "Marina", "Senzo Mall", "Sahl Hasheesh", "Makadi", "El Helal",
        };
        (string from, string to, int km)[] roads =
        {
            ("Warehouse", "El Dahar", 3), ("Warehouse", "El Helal", 4), ("Warehouse", "El Ahyaa", 8),
            ("El Dahar", "Sakkala", 4), ("El Dahar", "El Helal", 2), ("El Dahar", "El Ahyaa", 9),
            ("El Ahyaa", "El Gouna", 14), ("El Helal", "Sakkala", 3), ("Sakkala", "Marina", 1),
            ("Sakkala", "El Kawther", 4), ("Marina", "El Kawther", 5), ("El Kawther", "El Mamsha", 3),
            ("El Kawther", "Airport", 4), ("El Kawther", "Mubarak 6", 3), ("Mubarak 6", "Airport", 5),
            ("Mubarak 6", "Hurghada University", 4), ("Hurghada University", "Airport", 6),
            ("El Mamsha", "Senzo Mall", 6), ("Airport", "Senzo Mall", 7),
            ("Hurghada University", "Senzo Mall", 8), ("Senzo Mall", "Sahl Hasheesh", 9),
            ("Sahl Hasheesh", "Makadi", 12),
        };

        using SqliteTransaction transaction = connection.BeginTransaction();
        for (int i = 0; i < places.Length; i++)
            Run("INSERT INTO places (id, name) VALUES ($a, $b)", i, places[i]);
        foreach (var (from, to, km) in roads)
            Run("INSERT INTO roads (from_place, to_place, km) VALUES ($a, $b, $c)",
                Array.IndexOf(places, from), Array.IndexOf(places, to), km);
        transaction.Commit();
    }
}
