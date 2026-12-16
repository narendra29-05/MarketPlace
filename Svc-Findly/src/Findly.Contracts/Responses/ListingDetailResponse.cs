using Findly.Contracts.Responses;
using Findly.Domain.Enums;
using Findly.Domain.Repositories;

namespace Findly.Contracts.Responses;

public class ListingDetailResponse
{
    public int Id { get; set; }
    public string Name { get; set; }
    public string Slug { get; set; }
    public string? Tagline { get; set; }
    public string ShortDescription { get; set; }
    public string? Description { get; set; }
    public string? LogoUrl { get; set; }
    public string WebsiteUrl { get; set; }
    public string? DemoUrl { get; set; }
    public int? FoundedYear { get; set; }
    public int VendorId { get; set; }
    public string? VendorCompanyName { get; set; }
    public PricingType PricingType { get; set; }
    public decimal? StartingPrice { get; set; }
    public decimal? PricePerUser { get; set; }
    public bool HasFreeTrial { get; set; }
    public int? FreeTrialDays { get; set; }
    public decimal AverageRating { get; set; }
    public decimal FeaturesRating { get; set; }
    public decimal ValueForMoneyRating { get; set; }
    public decimal CustomerSupportRating { get; set; }
    public int ReviewCount { get; set; }
    public decimal? StartingPriceInr { get; set; }
    public bool IsFeatured { get; set; }
    public ListingAttributes? Attributes { get; set; }
    public List<MediaItem> Media { get; set; } = [];
    public List<FeatureItem> Features { get; set; } = [];
    public List<PlanItem> Plans { get; set; } = [];
    public List<string> Integrations { get; set; } = [];
    public List<int> RatingDistribution { get; set; } = [];

    public List<CategoryResponse> Categories { get; set; } = [];
}
