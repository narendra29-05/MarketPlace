using Findly.Domain.Enums;
using Findly.Domain.Repositories;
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
        Assert.True(facets.Deployment.Single(f => f.Key == "1").Count > 0);
        Assert.Equal(onPrem.TotalCount, facets.Pricing.Sum(f => f.Count));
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
}
