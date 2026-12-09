using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Wassal.Controllers;

[ApiController]
[Route("api/v1/orders")]
[Authorize(Roles = Roles.Leader)]
public class OrdersController(AppDbContext db, CityMap city, UserManager<AppUser> users) : ControllerBase
{
    public record CreateOrderRequest(
        int? CustomerId, CustomersController.CustomerRequest? NewCustomer, int? PlaceId, string? Address,
        string? Description, int Price, int? DeliveryFee, bool Prepaid);
    public record UpdateOrderRequest(int PlaceId, string? Address, string? Description, int Price, int? DeliveryFee, bool Prepaid);
    public record AssignRequest(List<int>? OrderIds, Guid RiderId);

    [HttpGet]
    public async Task<List<OrderView>> List(string? date, OrderStatus? status, Guid? riderId)
    {
        var (from, to) = EgyptTime.UtcRange(Input.Day(date, EgyptTime.Today()));
        IQueryable<Order> query = OrderView.Query(db).Where(o => o.CreatedAt >= from && o.CreatedAt < to);
        if (riderId is not null) query = query.Where(o => o.RiderId == riderId);
        return (await query.OrderByDescending(o => o.Id).ToListAsync())
            .Where(o => status is null || o.Status == status)
            .Select(o => OrderView.From(o, city))
            .ToList();
    }

    [HttpGet("open")]
    public async Task<List<OrderView>> Open() =>
        (await OrderView.Query(db).Where(o => o.DeliveredAt == null && o.CancelledAt == null).ToListAsync())
            .OrderBy(o => city.NameOf(o.PlaceId)).ThenBy(o => o.CreatedAt)
            .Select(o => OrderView.From(o, city))
            .ToList();

    [HttpGet("quote")]
    public FeeQuote Quote(int placeId) => city.Quote(placeId);

    [HttpPost]
    public async Task<IActionResult> Create(CreateOrderRequest request)
    {
        Customer customer;
        if (request.CustomerId is int customerId)
            customer = await db.Customers.FindAsync(customerId) ?? throw AppError.NotFound("No customer with this id.");
        else if (request.NewCustomer is { } input)
            customer = await CustomersController.NewAsync(db, city, input);
        else
            throw AppError.BadRequest("Choose a customer or enter a new one.");

        var order = new Order { Customer = customer, CreatedAt = DateTime.UtcNow };
        Fill(order, request.PlaceId ?? customer.PlaceId, request.Address ?? customer.Address,
            request.Description, request.Price, request.DeliveryFee, request.Prepaid);
        db.Orders.Add(order);
        await db.SaveChangesAsync();
        return Created($"/api/v1/orders/{order.Id}", OrderView.From(order, city));
    }

    [HttpPut("{id:int}")]
    public async Task<OrderView> Update(int id, UpdateOrderRequest request) => await ChangeAsync(id, order =>
        Fill(order, request.PlaceId, request.Address, request.Description, request.Price, request.DeliveryFee, request.Prepaid));

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        Order order = await LoadAsync(id);
        order.CheckDeletable();
        db.Orders.Remove(order);
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("assign")]
    public async Task<IActionResult> Assign(AssignRequest request)
    {
        List<int> ids = (request.OrderIds ?? []).Distinct().ToList();
        if (ids.Count is < 1 or > 50) throw AppError.BadRequest("Choose 1 to 50 orders.");

        AppUser? rider = await users.FindByIdAsync(request.RiderId.ToString());
        if (rider is null || !await users.IsInRoleAsync(rider, Roles.Rider) || await users.IsLockedOutAsync(rider))
            throw AppError.BadRequest("Choose an active rider.");

        List<Order> orders = await db.Orders.Where(o => ids.Contains(o.Id)).ToListAsync();
        if (orders.Count != ids.Count) throw AppError.NotFound("Some of these orders do not exist.");
        foreach (Order order in orders) order.Assign(rider.Id);
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("{id:int}/cancel")]
    public async Task<OrderView> Cancel(int id) => await ChangeAsync(id, o => o.Cancel(DateTime.UtcNow));

    [HttpPost("{id:int}/undeliver")]
    public async Task<OrderView> Undeliver(int id) => await ChangeAsync(id, o => o.Undeliver());

    [HttpPut("{id:int}/amount")]
    public async Task<OrderView> FixAmount(int id, AmountRequest request) =>
        await ChangeAsync(id, o => o.FixAmount(Input.Number(request.CollectedAmount, "Collected amount", 0, 200_000)));

    private void Fill(Order order, int placeId, string? address, string? description, int price, int? deliveryFee, bool prepaid)
    {
        var (km, quotedFee) = city.Quote(placeId);
        order.Edit(placeId, km,
            Input.Text(address, "Address", 3, 200),
            Input.Text(description, "Description", 1, 200),
            Input.Number(price, "Price", 0, 100_000),
            deliveryFee is int given ? Input.Number(given, "Delivery fee", 0, 10_000) : quotedFee,
            prepaid);
    }

    private async Task<OrderView> ChangeAsync(int id, Action<Order> change)
    {
        Order order = await LoadAsync(id);
        change(order);
        await db.SaveChangesAsync();
        return OrderView.From(order, city);
    }

    private async Task<Order> LoadAsync(int id) =>
        await OrderView.Query(db).SingleOrDefaultAsync(o => o.Id == id) ?? throw AppError.NotFound("No order with this number.");
}
