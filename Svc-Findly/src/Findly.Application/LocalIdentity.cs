namespace Findly.Application;

/// <summary>
/// Fixed local-development identity — authentication is disabled, every request
/// runs as the seeded admin account (admin@findly.local, Users.Id = 1).
/// Vendor flows resolve the vendor link from that Users row after onboarding.
/// </summary>
public static class LocalIdentity
{
    public const int UserId = 1;
    public const string Email = "admin@findly.local";
    public const string Name = "Findly Admin";

    /// <summary>Identity written to CreatedBy/UpdatedBy audit columns.</summary>
    public const string AuditName = Email;
}
