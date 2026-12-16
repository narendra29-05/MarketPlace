using System.Text.RegularExpressions;

namespace Findly.Contracts.Common;

/// <summary>
/// Phone numbers arrive as people type them ("+91 98765-01234", "(415) 555-0101");
/// separators are stripped so validation and storage always see E.164 form.
/// </summary>
public static class PhoneNumber
{
    private static readonly Regex Separators = new(@"[\s\-().]", RegexOptions.Compiled);
    private static readonly Regex E164 = new(@"^\+?[1-9]\d{1,14}$", RegexOptions.Compiled);

    public static string? Normalize(string? value) =>
        value is null ? null : Separators.Replace(value, string.Empty);

    public static bool IsValid(string? value) =>
        !string.IsNullOrEmpty(value) && E164.IsMatch(Normalize(value)!);
}
