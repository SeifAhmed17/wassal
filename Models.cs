namespace HurghadaDelivery;

public record Customer(int Id, string Name, string Phone, int PlaceId);

public record Order(int Id, int CustomerId, int PlaceId, int Price, int DistanceKm);

/// <summary>A road between two places, with its length in km.</summary>
public record Edge(int From, int To, int Km);
