using System.Text;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Wassal;
using Wassal.Data;

if (args.Contains("--test"))
{
    SelfTest.Run();
    return;
}

var builder = WebApplication.CreateBuilder(args);

// Secrets live in user secrets (locally) or in appsettings.Production.json written by deploy.ps1, never in a project file.
string Secret(string key, string example) =>
    builder.Configuration[key] is { Length: > 0 } value
        ? value
        : throw new InvalidOperationException(
            $"{key} is missing. In the backend folder run: dotnet user-secrets set \"{key}\" \"{example}\"");

// Database, and the map loaded from it once
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(Secret("ConnectionStrings:DefaultConnection", "<connection string from Seif>")));
builder.Services.AddSingleton<CityMap>(CityMap.Load);

// Accounts, with HHMS's password rules
builder.Services.AddIdentityCore<AppUser>(options =>
    {
        options.User.RequireUniqueEmail = true;
        options.Password.RequiredLength = 8;
        options.Password.RequireUppercase = true;
        options.Password.RequireLowercase = true;
        options.Password.RequireDigit = true;
        options.Password.RequireNonAlphanumeric = false;
    })
    .AddRoles<IdentityRole<Guid>>()
    .AddEntityFrameworkStores<AppDbContext>()
    .AddDefaultTokenProviders();

// Access tokens (JWT), checked on every request
string jwtKey = Secret("Jwt:Key", "<at least 32 random characters>");
if (Encoding.UTF8.GetByteCount(jwtKey) < 32)
    throw new InvalidOperationException(
        "Jwt:Key is too short (needs at least 32 bytes). In the backend folder run: dotnet user-secrets set \"Jwt:Key\" \"<at least 32 random characters>\"");
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidateAudience = true,
            ValidAudience = builder.Configuration["Jwt:Audience"],
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromMinutes(1),
            RoleClaimType = "role",
            NameClaimType = "sub",
        };
    });
builder.Services.AddAuthorization();
builder.Services.AddSingleton<TokenService>();

// Errors as ProblemDetails
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<AppErrorHandler>();

builder.Services.AddControllers()
    .AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddOpenApi(options => options.AddJwtBearer());

var app = builder.Build();

if (app.Configuration.GetValue<bool>("MigrateDatabaseOnStartup"))
{
    await using var scope = app.Services.CreateAsyncScope();
    await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.MigrateAsync();
}
await DbSeeder.SeedAsync(app.Services);

app.UseExceptionHandler();
app.UseStatusCodePages();
if (!app.Environment.IsDevelopment()) app.UseHttpsRedirection();

app.MapOpenApi();
app.UseSwaggerUI(options =>
{
    options.SwaggerEndpoint("/openapi/v1.json", "Wassal API v1");
    options.DocumentTitle = "Wassal API";
    options.EnablePersistAuthorization();
});

// The built frontend, when deploy.ps1 copied it into wwwroot; otherwise / opens Swagger.
if (app.Environment.WebRootFileProvider.GetFileInfo("index.html").Exists)
{
    // index.html must be re-checked on every load: a redeploy deletes the old hashed assets it points at.
    // Hashed assets keep their default caching.
    var noCacheIndex = new StaticFileOptions
    {
        OnPrepareResponse = context =>
        {
            if (context.File.Name == "index.html")
                context.Context.Response.Headers.CacheControl = "no-cache";
        }
    };
    app.UseDefaultFiles();
    app.UseStaticFiles(noCacheIndex);
    app.MapFallbackToFile("{*path:nonfile:regex(^(?!api/).*$)}", "index.html", noCacheIndex);
}
else
{
    app.MapGet("/", () => Results.Redirect("/swagger")).ExcludeFromDescription();
}

app.UseAuthentication();

// Until a user changes a password someone else gave him, only /api/v1/auth answers him.
// A middleware, not a default policy: ASP.NET skips the default policy on endpoints that name a role.
app.Use(async (context, next) =>
{
    if (context.User.HasClaim("mcp", "true")
        && context.Request.Path.StartsWithSegments("/api")
        && !context.Request.Path.StartsWithSegments("/api/v1/auth"))
        throw AppError.Forbidden("Change your password first.");
    await next(context);
});

app.UseAuthorization();
app.MapControllers();

app.Run();
