using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Wassal.Data;

namespace Wassal.Controllers;

[ApiController]
[Route("api/v1/customers")]
[Authorize(Roles = Roles.Leader)]
public class CustomersController(AppDbContext db, CityMap city) : ControllerBase
{
    public record CustomerRequest(string? Name, string? Phone, int PlaceId, string? Address);
    public record CustomerView(int Id, string Name, string Phone, int PlaceId, string PlaceName, string Address, int OrderCount);

    /// <summary>Name contains the text, or phone starts with its digits. A to Z, at most 100.</summary>
    [HttpGet]
    public async Task<List<CustomerView>> List(string? search)
    {
        IQueryable<Customer> query = db.Customers;
        if (!string.IsNullOrWhiteSpace(search))
        {
            string text = search.Trim(), digits = Input.CleanPhone(text);
            query = digits.Length > 0
                ? query.Where(c => c.Name.Contains(text) || c.Phone.StartsWith(digits))
                : query.Where(c => c.Name.Contains(text));
        }
        return await ViewAsync(query.OrderBy(c => c.Name).Take(100));
    }

    /// <summary>The order form looks the customer up by mobile number.</summary>
    [HttpGet("by-phone")]
    public async Task<CustomerView> ByPhone(string? phone)
    {
        string digits = Input.Phone(phone);
        return (await ViewAsync(db.Customers.Where(c => c.Phone == digits))).SingleOrDefault()
            ?? throw AppError.NotFound("No customer with this mobile number.");
    }

    [HttpPost]
    public async Task<IActionResult> Create(CustomerRequest request)
    {
        var (name, phone, placeId, address) = Validate(request, city);
        if (await db.Customers.AnyAsync(c => c.Phone == phone))
            throw AppError.Conflict("A customer with this mobile number already exists.");

        var customer = new Customer { Name = name, Phone = phone, PlaceId = placeId, Address = address };
        db.Customers.Add(customer);
        await db.SaveChangesAsync();
        return Created($"/api/v1/customers/{customer.Id}", (await ViewAsync(db.Customers.Where(c => c.Id == customer.Id))).Single());
    }

    [HttpPut("{id:int}")]
    public async Task<CustomerView> Update(int id, CustomerRequest request)
    {
        Customer customer = await db.Customers.FindAsync(id) ?? throw AppError.NotFound("No customer with this id.");
        var (name, phone, placeId, address) = Validate(request, city);
        if (await db.Customers.AnyAsync(c => c.Phone == phone && c.Id != id))
            throw AppError.Conflict("Another customer has this mobile number.");

        customer.Name = name;
        customer.Phone = phone;
        customer.PlaceId = placeId;
        customer.Address = address; // old orders keep the address they were made with
        await db.SaveChangesAsync();
        return (await ViewAsync(db.Customers.Where(c => c.Id == id))).Single();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        Customer customer = await db.Customers.FindAsync(id) ?? throw AppError.NotFound("No customer with this id.");
        if (await db.Orders.AnyAsync(o => o.CustomerId == id))
            throw AppError.Conflict("This customer has orders, so he cannot be deleted.");
        db.Customers.Remove(customer);
        await db.SaveChangesAsync();
        return NoContent();
    }

    /// <summary>The customer input limits; the order form uses them for a new customer too.</summary>
    public static (string Name, string Phone, int PlaceId, string Address) Validate(CustomerRequest request, CityMap city) => (
        Input.Text(request.Name, "Name", 2, 60),
        Input.Phone(request.Phone),
        city.RequirePlace(request.PlaceId),
        Input.Text(request.Address, "Address", 3, 200));

    private async Task<List<CustomerView>> ViewAsync(IQueryable<Customer> query) =>
        (await query
            .Select(c => new { c.Id, c.Name, c.Phone, c.PlaceId, c.Address, Orders = db.Orders.Count(o => o.CustomerId == c.Id) })
            .ToListAsync())
        .Select(c => new CustomerView(c.Id, c.Name, c.Phone, c.PlaceId, city.NameOf(c.PlaceId), c.Address, c.Orders))
        .ToList();
}
