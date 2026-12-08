using Wassal;

if (args.Contains("--test"))
{
    SelfTest.Run();
    return;
}

var app = WebApplication.CreateBuilder(args).Build();
app.MapGet("/", () => "Wassal");
app.Run();
