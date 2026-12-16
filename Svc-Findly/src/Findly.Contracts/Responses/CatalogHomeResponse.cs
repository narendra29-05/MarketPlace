using Findly.Domain.Repositories;

namespace Findly.Contracts.Responses;

public class CatalogHomeResponse
{
    public HomeStats Stats { get; set; } = new(0, 0, 0, 0);
    public List<ListingSummaryResponse> Featured { get; set; } = [];
    public List<ListingSummaryResponse> TopRated { get; set; } = [];
    public List<CategoryGroupResponse> CategoryGroups { get; set; } = [];
    public List<MapPoint> MapPoints { get; set; } = [];
}

public class CategoryGroupResponse
{
    public string Name { get; set; } = "";
    public List<CategoryWithCount> Categories { get; set; } = [];
}
