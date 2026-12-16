using Findly.Domain.Enums;

namespace Findly.Domain.Repositories;

public sealed record ListingSearchCriteria(
    string? Search,
    int? CategoryId,
    string? CategorySlug,
    PricingType? PricingType,
    decimal? MinRating,
    bool? HasFreeTrial,
    ListingSortBy SortBy,
    int Page,
    int PageSize,
    IReadOnlyList<string>? CategorySlugs = null,
    decimal? MinPrice = null,
    decimal? MaxPrice = null,
    int? Deployment = null,
    int? CompanySize = null,
    bool? FeaturedOnly = null);
