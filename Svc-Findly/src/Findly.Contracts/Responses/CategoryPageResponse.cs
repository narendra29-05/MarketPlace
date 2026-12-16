using Findly.Domain.Repositories;

namespace Findly.Contracts.Responses;

public class CategoryPageResponse
{
    public CategoryWithCount Category { get; set; } = null!;
    public CategoryStatsResponse Stats { get; set; } = new();
    public List<GridPointResponse> Grid { get; set; } = [];
    public List<ListingSummaryResponse> Leaders { get; set; } = [];
}

public class CategoryStatsResponse
{
    public int Products { get; set; }
    public int Reviews { get; set; }
    public decimal AverageRating { get; set; }
}

public class GridPointResponse
{
    public int Id { get; set; }
    public string Slug { get; set; } = "";
    public string Name { get; set; } = "";
    public decimal Satisfaction { get; set; }
    public decimal Presence { get; set; }
    public string Quadrant { get; set; } = "";
}
