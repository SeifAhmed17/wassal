using Microsoft.AspNetCore.Identity;

namespace Wassal.Models;

/// <summary>A login. The email is the user name. Leader or Rider, by Identity role.</summary>
public class AppUser : IdentityUser<Guid>
{
    public string FullName { get; set; } = "";

    /// <summary>True for every password someone else gave: the first leader, a new account, a reset.</summary>
    public bool MustChangePassword { get; set; }
}
