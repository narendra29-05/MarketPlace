using Dapper;
using Findly.Domain.Enums;
using Findly.Domain.Repositories;

namespace Findly.Infrastructure.Persistence.Repositories;

internal sealed class CatalogReadRepository : ICatalogReadRepository
{
    private static readonly int Published = (int)ListingStatus.Published;
    private static readonly int Approved = (int)ReviewStatus.Approved;

    private readonly DatabaseContext _context;

    public CatalogReadRepository(DatabaseContext context) => _context = context;

    public async Task<HomeStats> GetHomeStatsAsync(CancellationToken ct)
    {
        const string sql = """
            SELECT
              (SELECT COUNT(*) FROM [fin].[Listings] WHERE [Status] = @Published) AS Products,
              (SELECT COUNT(*) FROM [fin].[Reviews] WHERE [Status] = @Approved) AS Reviews,
              (SELECT COUNT(*) FROM [fin].[Categories] WHERE [IsActive] = 1) AS Categories,
              (SELECT COUNT(DISTINCT [VendorId]) FROM [fin].[Listings] WHERE [Status] = @Published) AS Vendors;
            """;
        var row = await _context.Connection.QuerySingleAsync(sql, new { Published, Approved }, _context.CurrentTransaction);
        return new HomeStats((int)row.Products, (int)row.Reviews, (int)row.Categories, (int)row.Vendors);
    }

    public async Task<IReadOnlyList<MapPoint>> GetMapPointsAsync(int? categoryId, CancellationToken ct)
    {
        const string sql = """
            SELECT l.[Id], l.[Slug], l.[Name],
                   COALESCE(g.[GroupName], 'Other') AS CategoryGroup,
                   CAST(l.[AverageRating] AS DECIMAL(9,2)) AS Rating,
                   l.[ReviewCount]
            FROM [fin].[Listings] l
            OUTER APPLY (
                SELECT TOP 1 c.[GroupName]
                FROM [fin].[ListingCategories] lc
                JOIN [fin].[Categories] c ON c.[Id] = lc.[CategoryId]
                WHERE lc.[ListingId] = l.[Id]
                  AND (@CategoryId IS NULL OR c.[Id] = @CategoryId)
                ORDER BY c.[SortOrder], c.[Id]) g
            WHERE l.[Status] = @Published
              AND (@CategoryId IS NULL OR EXISTS (
                    SELECT 1 FROM [fin].[ListingCategories] x
                    WHERE x.[ListingId] = l.[Id] AND x.[CategoryId] = @CategoryId))
            ORDER BY l.[Id];
            """;
        var rows = await _context.Connection.QueryAsync<MapPoint>(sql, new { Published, CategoryId = categoryId }, _context.CurrentTransaction);
        return rows.ToList();
    }

    private const string CategoryCountSql = """
        SELECT c.[Id], c.[Name], c.[Slug], c.[Description], c.[GroupName], c.[Icon], c.[SortOrder],
               (SELECT COUNT(*) FROM [fin].[ListingCategories] lc
                  JOIN [fin].[Listings] l ON l.[Id] = lc.[ListingId]
                 WHERE lc.[CategoryId] = c.[Id] AND l.[Status] = @Published) AS ProductCount
        FROM [fin].[Categories] c
        WHERE c.[IsActive] = 1
        """;

    public async Task<IReadOnlyList<CategoryWithCount>> GetCategoriesWithCountsAsync(CancellationToken ct)
    {
        var rows = await _context.Connection.QueryAsync<CategoryWithCount>(
            CategoryCountSql + " ORDER BY c.[GroupName], c.[SortOrder], c.[Name];",
            new { Published }, _context.CurrentTransaction);
        return rows.ToList();
    }

    public async Task<CategoryWithCount?> GetCategoryBySlugAsync(string slug, CancellationToken ct)
        => await _context.Connection.QueryFirstOrDefaultAsync<CategoryWithCount>(
            CategoryCountSql + " AND c.[Slug] = @Slug;",
            new { Published, Slug = slug }, _context.CurrentTransaction);

    public async Task<IReadOnlyList<int>> GetFeaturedListingIdsAsync(int take, CancellationToken ct)
    {
        var rows = await _context.Connection.QueryAsync<int>(
            """
            SELECT TOP (@Take) [Id] FROM [fin].[Listings]
            WHERE [Status] = @Published AND [IsFeatured] = 1
            ORDER BY [AverageRating] DESC, [ReviewCount] DESC, [Id];
            """,
            new { Take = take, Published }, _context.CurrentTransaction);
        return rows.ToList();
    }

    public async Task<ListingExtras> GetExtrasAsync(int listingId, CancellationToken ct)
    {
        var map = await GetExtrasAsync([listingId], ct);
        return map.TryGetValue(listingId, out var extras) ? extras : Empty;
    }

    private static readonly ListingExtras Empty = new(
        new ListingAttributes(1, 7, null, null, false, null), [], [], [], [], new int[5]);

    public async Task<IReadOnlyDictionary<int, ListingExtras>> GetExtrasAsync(IReadOnlyCollection<int> listingIds, CancellationToken ct)
    {
        if (listingIds.Count == 0)
            return new Dictionary<int, ListingExtras>();

        const string sql = """
            SELECT [Id] AS ListingId, [Deployment], [CompanySizes], [Languages], [SupportOptions], [IsFeatured], [HeadquartersCountry]
              FROM [fin].[Listings] WHERE [Id] IN @Ids;
            SELECT [ListingId], [Kind], [Url], [Caption] FROM [fin].[ListingMedia] WHERE [ListingId] IN @Ids ORDER BY [SortOrder], [Id];
            SELECT [ListingId], [GroupName], [Name], [Included] FROM [fin].[ListingFeatures] WHERE [ListingId] IN @Ids ORDER BY [Id];
            SELECT [ListingId], [Id], [Name], [PriceInr], [BillingPeriod], [PerUser], [Highlights], [IsPopular]
              FROM [fin].[PricingPlans] WHERE [ListingId] IN @Ids ORDER BY [SortOrder], [Id];
            SELECT [ListingId], [Name] FROM [fin].[ListingIntegrations] WHERE [ListingId] IN @Ids ORDER BY [Id];
            SELECT [ListingId], [OverallRating] AS Rating, COUNT(*) AS Cnt
              FROM [fin].[Reviews] WHERE [ListingId] IN @Ids AND [Status] = @Approved
              GROUP BY [ListingId], [OverallRating];
            """;

        using var multi = await _context.Connection.QueryMultipleAsync(
            sql, new { Ids = listingIds.ToArray(), Approved }, _context.CurrentTransaction);

        var attrs = (await multi.ReadAsync()).ToDictionary(r => (int)r.ListingId);
        var media = (await multi.ReadAsync()).ToLookup(r => (int)r.ListingId);
        var features = (await multi.ReadAsync()).ToLookup(r => (int)r.ListingId);
        var plans = (await multi.ReadAsync()).ToLookup(r => (int)r.ListingId);
        var integrations = (await multi.ReadAsync()).ToLookup(r => (int)r.ListingId);
        var ratings = (await multi.ReadAsync()).ToLookup(r => (int)r.ListingId);

        var result = new Dictionary<int, ListingExtras>();
        foreach (var (id, a) in attrs)
        {
            var distribution = new int[5];
            foreach (var r in ratings[id])
            {
                int rating = r.Rating;
                if (rating is >= 1 and <= 5)
                    distribution[rating - 1] = (int)r.Cnt;
            }

            result[id] = new ListingExtras(
                new ListingAttributes((int)a.Deployment, (int)a.CompanySizes, (string?)a.Languages,
                    (string?)a.SupportOptions, (bool)a.IsFeatured, (string?)a.HeadquartersCountry),
                media[id].Select(m => new MediaItem((int)m.Kind, (string)m.Url, (string?)m.Caption)).ToList(),
                features[id].Select(f => new FeatureItem((string)f.GroupName, (string)f.Name, (bool)f.Included)).ToList(),
                plans[id].Select(p => new PlanItem((int)p.Id, (string)p.Name, (decimal?)p.PriceInr, (int)p.BillingPeriod,
                    (bool)p.PerUser, SplitHighlights((string?)p.Highlights), (bool)p.IsPopular)).ToList(),
                integrations[id].Select(i => (string)i.Name).ToList(),
                distribution);
        }

        return result;
    }

    private static IReadOnlyList<string> SplitHighlights(string? raw)
        => string.IsNullOrWhiteSpace(raw)
            ? []
            : raw.Split(['\r', '\n'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).ToList();

    public async Task<IReadOnlyList<int>> GetAlternativeIdsAsync(int listingId, int take, CancellationToken ct)
    {
        var rows = await _context.Connection.QueryAsync<int>(
            """
            SELECT TOP (@Take) l.[Id]
            FROM [fin].[Listings] l
            WHERE l.[Status] = @Published AND l.[Id] <> @ListingId
              AND EXISTS (
                SELECT 1 FROM [fin].[ListingCategories] a
                JOIN [fin].[ListingCategories] b ON b.[CategoryId] = a.[CategoryId]
                WHERE a.[ListingId] = @ListingId AND b.[ListingId] = l.[Id])
            ORDER BY l.[AverageRating] DESC, l.[ReviewCount] DESC, l.[Id];
            """,
            new { Take = take, Published, ListingId = listingId }, _context.CurrentTransaction);
        return rows.ToList();
    }

    public async Task<SearchFacets> GetFacetsAsync(ListingSearchCriteria criteria, CancellationToken ct)
    {
        // Categories: counts ignore the category filter.
        var (catWhere, catParams) = ListingSearchFilter.Build(criteria, FacetGroup.Category);
        var categories = (await _context.Connection.QueryAsync<FacetCount>($"""
            SELECT c.[Slug] AS [Key], c.[Name] AS [Label], COUNT(DISTINCT l.[Id]) AS [Count]
            FROM [fin].[Listings] l
            JOIN [fin].[ListingCategories] lcf ON lcf.[ListingId] = l.[Id]
            JOIN [fin].[Categories] c ON c.[Id] = lcf.[CategoryId] AND c.[IsActive] = 1
            WHERE {catWhere}
            GROUP BY c.[Slug], c.[Name]
            ORDER BY COUNT(DISTINCT l.[Id]) DESC, c.[Name];
            """, catParams, _context.CurrentTransaction)).ToList();

        // Pricing
        var (prWhere, prParams) = ListingSearchFilter.Build(criteria, FacetGroup.Pricing);
        var pricingRows = (await _context.Connection.QueryAsync<(int Key, int Count)>($"""
            SELECT l.[PricingType] AS [Key], COUNT(*) AS [Count]
            FROM [fin].[Listings] l WHERE {prWhere} GROUP BY l.[PricingType];
            """, prParams, _context.CurrentTransaction)).ToDictionary(r => r.Key, r => r.Count);
        var pricing = new (int Key, string Label)[] { (1, "Free"), (2, "Freemium"), (3, "Paid"), (4, "Contact vendor") }
            .Select(f => new FacetCount(f.Key.ToString(), f.Label, pricingRows.GetValueOrDefault(f.Key))).ToList();

        var deployment = await FlagFacetAsync(criteria, FacetGroup.Deployment, "Deployment",
            [(1, "Cloud"), (2, "On-premise"), (4, "Mobile")]);
        var companySize = await FlagFacetAsync(criteria, FacetGroup.CompanySize, "CompanySizes",
            [(1, "Small business"), (2, "Mid-market"), (4, "Enterprise")]);

        return new SearchFacets(categories, pricing, deployment, companySize);
    }

    private async Task<IReadOnlyList<FacetCount>> FlagFacetAsync(
        ListingSearchCriteria criteria, FacetGroup group, string column, (int Flag, string Label)[] flags)
    {
        // column is one of two fixed literals passed by the callers above.
        var (where, parameters) = ListingSearchFilter.Build(criteria, group);
        var row = await _context.Connection.QuerySingleAsync($"""
            SELECT
              COALESCE(SUM(CASE WHEN (l.[{column}] & 1) <> 0 THEN 1 ELSE 0 END), 0) AS F1,
              COALESCE(SUM(CASE WHEN (l.[{column}] & 2) <> 0 THEN 1 ELSE 0 END), 0) AS F2,
              COALESCE(SUM(CASE WHEN (l.[{column}] & 4) <> 0 THEN 1 ELSE 0 END), 0) AS F4
            FROM [fin].[Listings] l WHERE {where};
            """, parameters, _context.CurrentTransaction);
        var counts = new Dictionary<int, int> { [1] = (int)row.F1, [2] = (int)row.F2, [4] = (int)row.F4 };
        return flags.Select(f => new FacetCount(f.Flag.ToString(), f.Label, counts[f.Flag])).ToList();
    }
}
