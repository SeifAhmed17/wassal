using Microsoft.AspNetCore.Identity;

namespace Wassal.Data;

public static class Roles
{
    public const string Leader = "Leader";
    public const string Rider = "Rider";
    public static readonly string[] All = [Leader, Rider];
}

/// <summary>A login. The email is the user name. Leader or Rider, by Identity role.</summary>
public class AppUser : IdentityUser<Guid>
{
    public string FullName { get; set; } = "";

    /// <summary>True for every password someone else gave: the first leader, a new account, a reset.</summary>
    public bool MustChangePassword { get; set; }
}

public class Place
{
    public int Id { get; set; } // 0 to 14, the graph's matrix index; 0 is the shop
    public string Name { get; set; } = "";
}

public class Road
{
    public int Id { get; set; }
    public int FromPlaceId { get; set; }
    public int ToPlaceId { get; set; }
    public int Km { get; set; }
}

public class Customer
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Phone { get; set; } = ""; // digits only, unique
    public int PlaceId { get; set; }
    public string Address { get; set; } = "";
}

public class Trip
{
    public int Id { get; set; }
    public Guid RiderId { get; set; }
    public DateTime StartedAt { get; set; }
}

public class RefreshToken
{
    public int Id { get; set; }
    public Guid UserId { get; set; }
    public string TokenHash { get; set; } = ""; // SHA-256 of the token, never the token itself
    public DateTime ExpiresAt { get; set; }
}

public enum OrderStatus { New, WithRider, Delivered, Cancelled }

/// <summary>
/// A delivery. Its status is worked out from the other columns, so it can never disagree
/// with them, and every change of status goes through one of the methods below (design 4.5).
/// </summary>
public class Order
{
    public int Id { get; set; }
    public int CustomerId { get; set; }
    public Customer Customer { get; set; } = null!;
    public int PlaceId { get; set; }
    public string Address { get; set; } = "";
    public string Description { get; set; } = "";
    public int Price { get; set; }
    public int DistanceKm { get; set; }
    public int DeliveryFee { get; set; }
    public bool Prepaid { get; set; }
    public Guid? RiderId { get; set; }
    public AppUser? Rider { get; set; }
    public int? TripId { get; set; }
    public int? TripStop { get; set; }
    public int? CollectedAmount { get; set; }
    public string? NotDeliveredReason { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? DeliveredAt { get; set; }
    public DateTime? CancelledAt { get; set; }
    public byte[] RowVersion { get; set; } = [];

    public int Total => Price + DeliveryFee;

    public OrderStatus Status =>
        CancelledAt != null ? OrderStatus.Cancelled
        : DeliveredAt != null ? OrderStatus.Delivered
        : RiderId != null ? OrderStatus.WithRider
        : OrderStatus.New;

    private bool IsOpen => Status is OrderStatus.New or OrderStatus.WithRider;

    public void Assign(Guid riderId)
    {
        Require(IsOpen, "assigned");
        RiderId = riderId;
        NotDeliveredReason = null;
        LeaveTrip();
    }

    public void Cancel(DateTime now)
    {
        Require(IsOpen, "cancelled");
        CancelledAt = now;
        LeaveTrip();
    }

    public void Deliver(int amount, DateTime now)
    {
        Require(Status == OrderStatus.WithRider, "delivered");
        DeliveredAt = now;
        CollectedAmount = Prepaid ? 0 : amount;
    }

    public void SendBack(string reason)
    {
        Require(Status == OrderStatus.WithRider, "sent back");
        RiderId = null;
        NotDeliveredReason = reason;
        LeaveTrip();
    }

    public void Undeliver()
    {
        Require(Status == OrderStatus.Delivered, "marked not delivered");
        DeliveredAt = null;
        CollectedAmount = null;
    }

    public void FixAmount(int amount)
    {
        Require(Status == OrderStatus.Delivered, "given a new amount");
        CollectedAmount = Prepaid ? 0 : amount;
    }

    /// <summary>The leader's edit. In a new area the trip's stop order no longer fits, so the order leaves the trip.</summary>
    public void Edit(int placeId, int distanceKm, string address, string description, int price, int deliveryFee, bool prepaid)
    {
        Require(IsOpen, "edited");
        if (placeId != PlaceId) LeaveTrip();
        PlaceId = placeId;
        DistanceKm = distanceKm;
        Address = address;
        Description = description;
        Price = price;
        DeliveryFee = deliveryFee;
        Prepaid = prepaid;
    }

    public void CheckDeletable() => Require(Status != OrderStatus.Delivered, "deleted");

    public void LeaveTrip()
    {
        TripId = null;
        TripStop = null;
    }

    private void Require(bool allowed, string action)
    {
        if (allowed) return;
        string state = Status switch
        {
            OrderStatus.New => "waiting for a rider",
            OrderStatus.WithRider => "with a rider",
            OrderStatus.Delivered => "delivered",
            _ => "cancelled",
        };
        throw AppError.Conflict($"Order {Id} is {state}, so it cannot be {action}.");
    }
}
