using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Wassal.Controllers;

[ApiController]
[Route("api/v1/customers")]
[Authorize(Roles = Roles.Leader)]
public class CustomersController(AppDbContext db, CityMap city) : ControllerBase
{
    public record CustomerRequest(string? Name, string? Phone, int PlaceId, string? Address);
    public record CustomerView(int Id, string Name, string Phone, int PlaceId, string PlaceName, string Address, int OrderCount);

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
        Customer customer = await NewAsync(db, city, request);
        db.Customers.Add(customer);
        await db.SaveChangesAsync();
        return Created($"/api/v1/customers/{customer.Id}", (await ViewAsync(db.Customers.Where(c => c.Id == customer.Id))).Single());
    }

    [HttpPut("{id:int}")]
    public async Task<CustomerView> Update(int id, CustomerRequest request)
    {
        Customer customer = await db.Customers.FindAsync(id) ?? throw AppError.NotFound("No customer with this id.");
        Customer input = Validate(request, city);
        if (await db.Customers.AnyAsync(c => c.Phone == input.Phone && c.Id != id))
            throw AppError.Conflict("Another customer has this mobile number.");

        (customer.Name, customer.Phone, customer.PlaceId, customer.Address) = (input.Name, input.Phone, input.PlaceId, input.Address);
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

    public static async Task<Customer> NewAsync(AppDbContext db, CityMap city, CustomerRequest request)
    {
        Customer customer = Validate(request, city);
        return await db.Customers.AnyAsync(c => c.Phone == customer.Phone)
            ? throw AppError.Conflict("A customer with this mobile number already exists.")
            : customer;
    }

    private static Customer Validate(CustomerRequest request, CityMap city) => new()
    {
        Name = Input.Text(request.Name, "Name", 2, 60),
        Phone = Input.Phone(request.Phone),
        PlaceId = city.RequirePlace(request.PlaceId),
        Address = Input.Text(request.Address, "Address", 3, 200),
    };

    private async Task<List<CustomerView>> ViewAsync(IQueryable<Customer> query) =>
        (await query
            .Select(c => new { c.Id, c.Name, c.Phone, c.PlaceId, c.Address, Orders = db.Orders.Count(o => o.CustomerId == c.Id) })
            .ToListAsync())
        .Select(c => new CustomerView(c.Id, c.Name, c.Phone, c.PlaceId, city.NameOf(c.PlaceId), c.Address, c.Orders))
        .ToList();
}
