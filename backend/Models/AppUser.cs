using Microsoft.AspNetCore.Identity;

namespace Wassal.Models;

public class AppUser : IdentityUser<Guid>
{
    public string FullName { get; set; } = "";
    public bool MustChangePassword { get; set; }
}
