using Dapper;
using Findly.Domain.Entities;
using Findly.Domain.Enums;
using Findly.Domain.Repositories;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Findly.IntegrationTests;

[Collection("api")]
public class CatalogReadRepositoryTests
{
    private readonly ApiFactory _factory;

    public CatalogReadRepositoryTests(ApiFactory factory) => _factory = factory;

    private static ListingSearchCriteria Criteria(int? deployment = null, int pageSize = 50) =>
        new(null, null, null, null, null, null, ListingSortBy.Rating, 1, pageSize, Deployment: deployment);

    [Fact]
    public async Task Extras_for_seeded_listing_has_plans_media_features()
    {
        using var scope = _factory.Services.CreateScope();
        var catalog = scope.ServiceProvider.GetRequiredService<ICatalogReadRepository>();
        var listings = scope.ServiceProvider.GetRequiredService<IListingRepository>();

        var page = await listings.SearchAsync(Criteria(), default);
        var listing = page.Items.First(l => l.ReviewCount > 0);

        var extras = await catalog.GetExtrasAsync(listing.Id, default);

        Assert.True(extras.Plans.Count >= 2);
        Assert.True(extras.Media.Count >= 1);
        Assert.NotEmpty(extras.Features);
        Assert.Equal(5, extras.RatingDistribution.Count);
        Assert.Equal(listing.ReviewCount, extras.RatingDistribution.Sum());
        Assert.Contains(extras.Plans, p => p.Highlights.Count > 0);
    }

    [Fact]
    public async Task Alternatives_share_a_category_and_exclude_self()
    {
        using var scope = _factory.Services.CreateScope();
        var catalog = scope.ServiceProvider.GetRequiredService<ICatalogReadRepository>();
        var listings = scope.ServiceProvider.GetRequiredService<IListingRepository>();

        var listing = (await listings.SearchAsync(Criteria(), default)).Items.First();
        var ids = await catalog.GetAlternativeIdsAsync(listing.Id, 5, default);

        Assert.NotEmpty(ids);
        Assert.DoesNotContain(listing.Id, ids);
        Assert.True(ids.Count <= 5);
    }

    [Fact]
    public async Task Facets_count_categories_for_empty_search()
    {
        using var scope = _factory.Services.CreateScope();
        var catalog = scope.ServiceProvider.GetRequiredService<ICatalogReadRepository>();

        var facets = await catalog.GetFacetsAsync(Criteria(), default);

        Assert.True(facets.Categories.Sum(c => c.Count) >= 60);
        Assert.Equal(4, facets.Pricing.Count);
        Assert.Equal(3, facets.Deployment.Count);
        Assert.Equal(3, facets.CompanySize.Count);
    }

    [Fact]
    public async Task Search_filters_by_deployment_flag()
    {
        using var scope = _factory.Services.CreateScope();
        var catalog = scope.ServiceProvider.GetRequiredService<ICatalogReadRepository>();
        var listings = scope.ServiceProvider.GetRequiredService<IListingRepository>();

        var all = await listings.SearchAsync(Criteria(), default);
        var onPrem = await listings.SearchAsync(Criteria(deployment: 2), default);

        Assert.True(onPrem.TotalCount > 0);
        Assert.True(onPrem.TotalCount < all.TotalCount);

        var extras = await catalog.GetExtrasAsync(onPrem.Items.Select(l => l.Id).ToList(), default);
        Assert.All(onPrem.Items, l => Assert.NotEqual(0, extras[l.Id].Attributes.Deployment & 2));

        // deployment facet ignores its own filter
        var facets = await catalog.GetFacetsAsync(Criteria(deployment: 2), default);
        Assert.Equal(onPrem.TotalCount, facets.Pricing.Sum(f => f.Count));

        // Deployment facet ignores its own filter: with Deployment=2 active, "1" must equal
        // the cloud-only search count, not the cloud AND on-prem count.
        var cloudOnly = await listings.SearchAsync(Criteria(deployment: 1), default);
        var cloudFacet = facets.Deployment.Single(f => f.Key == "1").Count;
        Assert.Equal(cloudOnly.TotalCount, cloudFacet);
        // had the facet kept its own filter it would count cloud AND on-prem (= the on-prem result, as
        // Deployment=2 is active); seed data makes those numbers differ so the test discriminates.
        Assert.NotEqual(onPrem.TotalCount, cloudOnly.TotalCount);
    }

    [Fact]
    public async Task Map_points_only_published()
    {
        using var scope = _factory.Services.CreateScope();
        var catalog = scope.ServiceProvider.GetRequiredService<ICatalogReadRepository>();
        var listings = scope.ServiceProvider.GetRequiredService<IListingRepository>();

        var points = await catalog.GetMapPointsAsync(null, default);
        var published = await listings.SearchAsync(Criteria(pageSize: 1), default);

        Assert.True(points.Count >= 60);
        Assert.Equal(published.TotalCount, points.Count);
        Assert.All(points, p => Assert.False(string.IsNullOrEmpty(p.CategoryGroup)));
    }

    // ---------- helpers ----------

    private static ListingSearchCriteria Make(
        IReadOnlyList<string>? slugs = null, PricingType? pricing = null, decimal? min = null, decimal? max = null,
        int? deployment = null, int? companySize = null, bool? featured = null) =>
        new(null, null, null, pricing, null, null, ListingSortBy.Rating, 1, 500,
            slugs, min, max, deployment, companySize, featured);

    private static decimal? MonthlyPrice(ListingExtras e)
    {
        var prices = e.Plans.Where(p => p.PriceInr.HasValue && p.BillingPeriod is 1 or 2)
            .Select(p => p.BillingPeriod == 1 ? p.PriceInr!.Value : p.PriceInr!.Value / 12m).ToList();
        return prices.Count == 0 ? null : prices.Min();
    }

    private static HashSet<int> Ids(PagedResult<Listing> r) => r.Items.Select(l => l.Id).ToHashSet();

    // ---------- price ----------

    [Fact]
    public async Task Price_filter_uses_monthly_equivalent_and_excludes_unpriced()
    {
        using var scope = _factory.Services.CreateScope();
        var catalog = scope.ServiceProvider.GetRequiredService<ICatalogReadRepository>();
        var listings = scope.ServiceProvider.GetRequiredService<IListingRepository>();

        var cs = _factory.Services.GetRequiredService<IConfiguration>().GetConnectionString("DefaultConnection");
        await using var conn = new SqlConnection(cs);
        var slug = "tmp-noplan-" + Guid.NewGuid().ToString("N")[..10];
        var tmpId = await conn.ExecuteScalarAsync<int>("""
            INSERT INTO [fin].[Listings] ([VendorId],[Name],[Slug],[ShortDescription],[WebsiteUrl],[PricingType],[Status])
            SELECT TOP 1 [VendorId], @Slug, @Slug, 'tmp', 'https://example.com', 3, 2 FROM [fin].[Listings];
            SELECT CAST(SCOPE_IDENTITY() AS INT);
            """, new { Slug = slug });
        try
        {
            var all = (await listings.SearchAsync(Make(), default)).Items;
            var extras = await catalog.GetExtrasAsync(all.Select(l => l.Id).ToList(), default);
            var price = all.ToDictionary(l => l.Id, l => MonthlyPrice(extras[l.Id]));

            Assert.Null(price[tmpId]);

            // a listing whose cheapest priced plan is yearly
            var yearly = all.First(l =>
            {
                var e = extras[l.Id];
                var min = MonthlyPrice(e);
                return min.HasValue && min > 12 && e.Plans.Any(p => p.BillingPeriod == 2 && p.PriceInr / 12m == min);
            });
            var yp = price[yearly.Id]!.Value;

            var within = Ids(await listings.SearchAsync(Make(min: yp - 1, max: yp + 1), default));
            Assert.Contains(yearly.Id, within);
            var below = Ids(await listings.SearchAsync(Make(max: yp - 1), default));
            Assert.DoesNotContain(yearly.Id, below);
            var above = Ids(await listings.SearchAsync(Make(min: yp + 1), default));
            Assert.DoesNotContain(yearly.Id, above);

            // free plan (price 0) counts as a price: included by MaxPrice=0
            var zero = Ids(await listings.SearchAsync(Make(max: 0), default));
            var expectedZero = all.Where(l => price[l.Id] == 0).Select(l => l.Id).ToHashSet();
            Assert.NotEmpty(expectedZero);
            Assert.True(expectedZero.SetEquals(zero));

            // unpriced listing excluded whenever any bound is set
            Assert.DoesNotContain(tmpId, Ids(await listings.SearchAsync(Make(max: 1_000_000), default)));
            Assert.DoesNotContain(tmpId, Ids(await listings.SearchAsync(Make(min: 0), default)));
            Assert.Contains(tmpId, Ids(await listings.SearchAsync(Make(), default)));

            // oracle for a mid-range window
            var expected = all.Where(l => price[l.Id] is { } v && v >= 500 && v <= 5000).Select(l => l.Id).ToHashSet();
            var actual = Ids(await listings.SearchAsync(Make(min: 500, max: 5000), default));
            Assert.True(expected.SetEquals(actual));
        }
        finally
        {
            await conn.ExecuteAsync("DELETE FROM [fin].[Listings] WHERE [Id] = @Id", new { Id = tmpId });
        }
    }

    // ---------- categories / facets ----------

    private async Task<(string A, string B)> TwoCategorySlugsAsync(ICatalogReadRepository catalog)
    {
        var cats = (await catalog.GetCategoriesWithCountsAsync(default)).Where(c => c.ProductCount > 0).ToList();
        Assert.True(cats.Count >= 2);
        return (cats[0].Slug, cats[^1].Slug);
    }

    [Fact]
    public async Task Category_slugs_are_or_across_slugs()
    {
        using var scope = _factory.Services.CreateScope();
        var catalog = scope.ServiceProvider.GetRequiredService<ICatalogReadRepository>();
        var listings = scope.ServiceProvider.GetRequiredService<IListingRepository>();
        var (a, b) = await TwoCategorySlugsAsync(catalog);

        var ra = Ids(await listings.SearchAsync(Make(slugs: [a]), default));
        var rb = Ids(await listings.SearchAsync(Make(slugs: [b]), default));
        var rab = Ids(await listings.SearchAsync(Make(slugs: [a, b]), default));

        Assert.NotEmpty(ra);
        Assert.NotEmpty(rb);
        Assert.True(ra.Union(rb).ToHashSet().SetEquals(rab));
    }

    [Fact]
    public async Task Category_facet_ignores_its_own_filter()
    {
        using var scope = _factory.Services.CreateScope();
        var catalog = scope.ServiceProvider.GetRequiredService<ICatalogReadRepository>();
        var listings = scope.ServiceProvider.GetRequiredService<IListingRepository>();
        var (a, b) = await TwoCategorySlugsAsync(catalog);

        var facets = await catalog.GetFacetsAsync(Make(slugs: [a]), default);
        var bCount = facets.Categories.Single(c => c.Key == b).Count;
        var bSearch = (await listings.SearchAsync(Make(slugs: [b]), default)).TotalCount;

        Assert.Equal(bSearch, bCount);
    }

    [Fact]
    public async Task Pricing_facet_ignores_its_own_filter()
    {
        using var scope = _factory.Services.CreateScope();
        var catalog = scope.ServiceProvider.GetRequiredService<ICatalogReadRepository>();
        var listings = scope.ServiceProvider.GetRequiredService<IListingRepository>();

        var facets = await catalog.GetFacetsAsync(Make(pricing: PricingType.Free), default);
        foreach (var f in facets.Pricing)
        {
            var type = (PricingType)int.Parse(f.Key);
            var expected = (await listings.SearchAsync(Make(pricing: type), default)).TotalCount;
            Assert.Equal(expected, f.Count);
        }
        Assert.True(facets.Pricing.Count(f => f.Count > 0) >= 2);
    }

    [Fact]
    public async Task Company_size_filter_and_facet_ignore_semantics()
    {
        using var scope = _factory.Services.CreateScope();
        var catalog = scope.ServiceProvider.GetRequiredService<ICatalogReadRepository>();
        var listings = scope.ServiceProvider.GetRequiredService<IListingRepository>();

        var enterprise = await listings.SearchAsync(Make(companySize: 4), default);
        Assert.True(enterprise.TotalCount > 0);
        var extras = await catalog.GetExtrasAsync(enterprise.Items.Select(l => l.Id).ToList(), default);
        Assert.All(enterprise.Items, l => Assert.NotEqual(0, extras[l.Id].Attributes.CompanySizes & 4));

        var facets = await catalog.GetFacetsAsync(Make(companySize: 4), default);
        var small = (await listings.SearchAsync(Make(companySize: 1), default)).TotalCount;
        Assert.Equal(small, facets.CompanySize.Single(f => f.Key == "1").Count);
    }

    [Fact]
    public async Task Featured_only_returns_only_featured()
    {
        using var scope = _factory.Services.CreateScope();
        var catalog = scope.ServiceProvider.GetRequiredService<ICatalogReadRepository>();
        var listings = scope.ServiceProvider.GetRequiredService<IListingRepository>();

        var featured = await listings.SearchAsync(Make(featured: true), default);
        Assert.NotEmpty(featured.Items);
        var extras = await catalog.GetExtrasAsync(featured.Items.Select(l => l.Id).ToList(), default);
        Assert.All(featured.Items, l => Assert.True(extras[l.Id].Attributes.IsFeatured));
    }

    [Fact]
    public async Task Plan_highlights_have_no_blank_entries()
    {
        using var scope = _factory.Services.CreateScope();
        var catalog = scope.ServiceProvider.GetRequiredService<ICatalogReadRepository>();
        var listings = scope.ServiceProvider.GetRequiredService<IListingRepository>();

        var all = (await listings.SearchAsync(Make(), default)).Items;
        var extras = await catalog.GetExtrasAsync(all.Select(l => l.Id).ToList(), default);
        var highlights = extras.Values.SelectMany(e => e.Plans).SelectMany(p => p.Highlights).ToList();

        Assert.NotEmpty(highlights);
        Assert.All(highlights, h =>
        {
            Assert.False(string.IsNullOrWhiteSpace(h));
            Assert.Equal(h.Trim(), h);
            Assert.DoesNotContain('\n', h);
        });
    }

    // ---------- simple reads ----------

    [Fact]
    public async Task Home_stats_categories_and_featured_reads()
    {
        using var scope = _factory.Services.CreateScope();
        var catalog = scope.ServiceProvider.GetRequiredService<ICatalogReadRepository>();

        var stats = await catalog.GetHomeStatsAsync(default);
        Assert.True(stats.Products >= 60);
        Assert.True(stats.Reviews >= 500);
        Assert.True(stats.Categories > 0);
        Assert.True(stats.Vendors > 0);

        var cats = await catalog.GetCategoriesWithCountsAsync(default);
        Assert.Contains(cats, c => c.ProductCount > 0);
        var keys = cats.Select(c => (c.GroupName ?? "", c.SortOrder)).ToList();
        Assert.Equal(keys.OrderBy(k => k.Item1, StringComparer.OrdinalIgnoreCase).ThenBy(k => k.Item2).ToList(), keys);

        var known = await catalog.GetCategoryBySlugAsync(cats[0].Slug, default);
        Assert.NotNull(known);
        Assert.Equal(cats[0].Id, known!.Id);
        Assert.Equal(cats[0].ProductCount, known.ProductCount);
        Assert.Null(await catalog.GetCategoryBySlugAsync("no-such-category-" + Guid.NewGuid().ToString("N"), default));

        var featuredIds = await catalog.GetFeaturedListingIdsAsync(3, default);
        Assert.InRange(featuredIds.Count, 1, 3);
        var extras = await catalog.GetExtrasAsync(featuredIds, default);
        Assert.All(featuredIds, id => Assert.True(extras[id].Attributes.IsFeatured));
    }
}
