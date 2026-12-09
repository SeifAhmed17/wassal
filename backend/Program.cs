using System.Text;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;

var builder = WebApplication.CreateBuilder(args);

string Secret(string key, string example) => builder.Configuration[key] is { Length: > 0 } value
    ? value
    : throw new InvalidOperationException($"{key} is missing. In the backend folder run: dotnet user-secrets set \"{key}\" \"{example}\"");

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(Secret("ConnectionStrings:DefaultConnection", "<connection string from Seif>")));
builder.Services.AddSingleton<CityMap>(CityMap.Load);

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

string jwtKey = Secret("Jwt:Key", "<at least 32 random characters>");
if (Encoding.UTF8.GetByteCount(jwtKey) < 32)
    throw new InvalidOperationException(
        "Jwt:Key is too short (needs at least 32 bytes). In the backend folder run: dotnet user-secrets set \"Jwt:Key\" \"<at least 32 random characters>\"");
var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey));
builder.Services.AddSingleton(new TokenService(signingKey));
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new()
        {
            ValidIssuer = TokenService.Issuer,
            ValidAudience = TokenService.Issuer,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = signingKey,
            ClockSkew = TimeSpan.FromMinutes(1),
            RoleClaimType = "role",
            NameClaimType = "sub",
        };
    });

builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<AppErrorHandler>();
builder.Services.AddControllers()
    .AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddOpenApi(options =>
{
    options.AddDocumentTransformer((document, _, _) =>
    {
        document.Info.Title = "Wassal API";
        document.Info.Description = "Log in with POST /api/v1/auth/login, copy the accessToken, then press Authorize and paste it.";
        document.Components ??= new();
        document.Components.SecuritySchemes ??= new Dictionary<string, IOpenApiSecurityScheme>();
        document.Components.SecuritySchemes["Bearer"] = new OpenApiSecurityScheme { Type = SecuritySchemeType.Http, Scheme = "bearer", BearerFormat = "JWT" };
        return Task.CompletedTask;
    });
    options.AddOperationTransformer((operation, context, _) =>
    {
        if (context.Description.ActionDescriptor.EndpointMetadata.OfType<IAuthorizeData>().Any())
            (operation.Security ??= []).Add(new() { [new OpenApiSecuritySchemeReference("Bearer", context.Document)] = [] });
        return Task.CompletedTask;
    });
});

var app = builder.Build();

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

if (app.Environment.WebRootFileProvider.GetFileInfo("index.html").Exists)
{
    var noCacheIndex = new StaticFileOptions
    {
        OnPrepareResponse = context =>
        {
            if (context.File.Name == "index.html") context.Context.Response.Headers.CacheControl = "no-cache";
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
