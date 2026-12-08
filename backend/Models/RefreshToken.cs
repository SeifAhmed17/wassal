namespace Wassal.Models;

public class RefreshToken
{
    public int Id { get; set; }
    public Guid UserId { get; set; }
    public string TokenHash { get; set; } = ""; // SHA-256 of the token, never the token itself
    public DateTime ExpiresAt { get; set; }
}
