using Findly.Domain.Enums;

namespace Findly.Contracts.Requests;

public class CatalogSearchRequest
{
    public string? Search { get; set; }
    public int? CategoryId { get; set; }
    public string? CategorySlug { get; set; }
    public PricingType? PricingType { get; set; }
    public decimal? MinRating { get; set; }
    public bool? HasFreeTrial { get; set; }
    public List<string>? CategorySlugs { get; set; }
    public decimal? MinPrice { get; set; }
    public decimal? MaxPrice { get; set; }
    public int? Deployment { get; set; }
    public int? CompanySize { get; set; }
    public bool? Featured { get; set; }
    public ListingSortBy SortBy { get; set; } = ListingSortBy.Rating;
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
