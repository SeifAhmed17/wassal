namespace Wassal.Models;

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
    public Guid? SentBackById { get; set; }
    public AppUser? SentBackBy { get; set; }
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
        Require(Status == OrderStatus.New, "assigned"); // an order already with a rider stays with him
        RiderId = riderId;
        NotDeliveredReason = null;
        SentBackById = null;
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
        SentBackById = RiderId; // the leader sees who sent it back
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
