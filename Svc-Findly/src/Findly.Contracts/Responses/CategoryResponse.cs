namespace Findly.Contracts.Responses;

public class CategoryResponse
{
    public int Id { get; set; }
    public string Name { get; set; }
    public string Slug { get; set; }
    public string? Description { get; set; }
    public string? IconUrl { get; set; }
    public bool IsActive { get; set; }
    public string? GroupName { get; set; }
    public string? Icon { get; set; }
    public int ProductCount { get; set; }

}
