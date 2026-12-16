namespace Findly.Domain.Repositories;

public sealed record HomeStats(int Products, int Reviews, int Categories, int Vendors);
public sealed record MapPoint(int Id, string Slug, string Name, string CategoryGroup, decimal Rating, int ReviewCount);
public sealed record CategoryWithCount(int Id, string Name, string Slug, string? Description, string? GroupName, string? Icon, int SortOrder, int ProductCount);
public sealed record ListingAttributes(int Deployment, int CompanySizes, string? Languages, string? SupportOptions, bool IsFeatured, string? HeadquartersCountry);
public sealed record MediaItem(int Kind, string Url, string? Caption);
public sealed record FeatureItem(string GroupName, string Name, bool Included);
public sealed record PlanItem(int Id, string Name, decimal? PriceInr, int BillingPeriod, bool PerUser, IReadOnlyList<string> Highlights, bool IsPopular);
public sealed record ListingExtras(
    ListingAttributes Attributes,
    IReadOnlyList<MediaItem> Media,
    IReadOnlyList<FeatureItem> Features,
    IReadOnlyList<PlanItem> Plans,
    IReadOnlyList<string> Integrations,
    IReadOnlyList<int> RatingDistribution);
public sealed record FacetCount(string Key, string Label, int Count);
public sealed record SearchFacets(
    IReadOnlyList<FacetCount> Categories,
    IReadOnlyList<FacetCount> Pricing,
    IReadOnlyList<FacetCount> Deployment,
    IReadOnlyList<FacetCount> CompanySize);
