namespace Wassal.Models;

/// <summary>The two Identity roles. Every account has exactly one.</summary>
public static class Roles
{
    public const string Leader = "Leader";
    public const string Rider = "Rider";
    public static readonly string[] All = [Leader, Rider];
}
