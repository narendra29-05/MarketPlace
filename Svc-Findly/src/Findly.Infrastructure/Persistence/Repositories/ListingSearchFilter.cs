using System.Text;
using Dapper;
using Findly.Domain.Enums;
using Findly.Domain.Repositories;

namespace Findly.Infrastructure.Persistence.Repositories;

/// <summary>Facet groups whose own filter can be left out when counting that facet.</summary>
internal enum FacetGroup { None, Category, Pricing, Deployment, CompanySize }

/// <summary>
/// Single source of the search WHERE clause (alias <c>l</c> = Listings). Built from fixed
/// fragments only; every user value is a parameter.
/// </summary>
internal static class ListingSearchFilter
{
    // Monthly-equivalent price: month = as is, year / 12, one-time ignored.
    private const string PriceExpr = """
        (SELECT MIN(CASE p.[BillingPeriod] WHEN 1 THEN p.[PriceInr] ELSE p.[PriceInr] / 12.0 END)
           FROM [fin].[PricingPlans] p
          WHERE p.[ListingId] = l.[Id] AND p.[PriceInr] IS NOT NULL AND p.[BillingPeriod] IN (1, 2))
        """;

    public static (string Where, DynamicParameters Parameters) Build(ListingSearchCriteria c, FacetGroup omit = FacetGroup.None)
    {
        var where = new StringBuilder("l.[Status] = @Published");
        var p = new DynamicParameters();
        p.Add("Published", (int)ListingStatus.Published);

        if (!string.IsNullOrWhiteSpace(c.Search))
        {
            where.Append("""
                 AND (l.[Name] LIKE @Search OR l.[Tagline] LIKE @Search
                      OR l.[ShortDescription] LIKE @Search OR l.[Description] LIKE @Search)
                """);
            p.Add("Search", $"%{c.Search.Trim()}%");
        }

        if (omit != FacetGroup.Category)
        {
            if (c.CategoryId.HasValue || !string.IsNullOrWhiteSpace(c.CategorySlug))
            {
                where.Append("""
                     AND EXISTS (
                        SELECT 1 FROM [fin].[ListingCategories] lc
                        JOIN [fin].[Categories] c ON c.Id = lc.CategoryId
                        WHERE lc.ListingId = l.Id
                          AND (@CategoryId IS NULL OR c.Id = @CategoryId)
                          AND (@CategorySlug IS NULL OR c.Slug = @CategorySlug))
                    """);
                p.Add("CategoryId", c.CategoryId);
                p.Add("CategorySlug", string.IsNullOrWhiteSpace(c.CategorySlug) ? null : c.CategorySlug);
            }

            if (c.CategorySlugs is { Count: > 0 })
            {
                where.Append("""
                     AND EXISTS (
                        SELECT 1 FROM [fin].[ListingCategories] lcs
                        JOIN [fin].[Categories] cs ON cs.Id = lcs.CategoryId
                        WHERE lcs.ListingId = l.Id AND cs.Slug IN @CategorySlugs)
                    """);
                p.Add("CategorySlugs", c.CategorySlugs.ToArray());
            }
        }

        if (c.PricingType.HasValue && omit != FacetGroup.Pricing)
        {
            where.Append(" AND l.[PricingType] = @PricingType");
            p.Add("PricingType", (int)c.PricingType.Value);
        }

        if (c.MinRating.HasValue)
        {
            where.Append(" AND l.[AverageRating] >= @MinRating");
            p.Add("MinRating", c.MinRating);
        }

        if (c.HasFreeTrial.HasValue)
        {
            where.Append(" AND l.[HasFreeTrial] = @HasFreeTrial");
            p.Add("HasFreeTrial", c.HasFreeTrial);
        }

        if (c.MinPrice.HasValue)
        {
            where.Append($" AND {PriceExpr} >= @MinPrice");
            p.Add("MinPrice", c.MinPrice);
        }

        if (c.MaxPrice.HasValue)
        {
            where.Append($" AND {PriceExpr} <= @MaxPrice");
            p.Add("MaxPrice", c.MaxPrice);
        }

        if (c.Deployment.HasValue && omit != FacetGroup.Deployment)
        {
            where.Append(" AND (l.[Deployment] & @Deployment) <> 0");
            p.Add("Deployment", c.Deployment);
        }

        if (c.CompanySize.HasValue && omit != FacetGroup.CompanySize)
        {
            where.Append(" AND (l.[CompanySizes] & @CompanySize) <> 0");
            p.Add("CompanySize", c.CompanySize);
        }

        if (c.FeaturedOnly == true)
            where.Append(" AND l.[IsFeatured] = 1");

        return (where.ToString(), p);
    }
}
