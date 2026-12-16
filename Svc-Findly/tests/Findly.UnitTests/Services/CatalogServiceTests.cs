using System.Reflection;
using AutoMapper;
using Findly.Application;
using Findly.Application.Services;
using Findly.Domain.Entities;
using Findly.Domain.Enums;
using Findly.Domain.Repositories;
using Microsoft.Extensions.Logging.Abstractions;
using NSubstitute;

namespace Findly.UnitTests.Services;

public class CatalogServiceTests
{
    private readonly IListingRepository _listings = Substitute.For<IListingRepository>();
    private readonly ICategoryRepository _categories = Substitute.For<ICategoryRepository>();
    private readonly IVendorRepository _vendors = Substitute.For<IVendorRepository>();
    private readonly IReviewRepository _reviews = Substitute.For<IReviewRepository>();
    private readonly ICatalogReadRepository _read = Substitute.For<ICatalogReadRepository>();
    private readonly CatalogService _service;

    public CatalogServiceTests()
    {
        var mapper = new MapperConfiguration(
            cfg => cfg.AddMaps(typeof(ApplicationModule).Assembly),
            NullLoggerFactory.Instance).CreateMapper();

        _service = new CatalogService(_listings, _categories, _vendors, _reviews, _read, mapper);

        _read.GetFeaturedListingIdsAsync(Arg.Any<int>(), Arg.Any<CancellationToken>()).Returns([]);
        _read.GetCategoriesWithCountsAsync(Arg.Any<CancellationToken>()).Returns([]);
        _read.GetMapPointsAsync(Arg.Any<int?>(), Arg.Any<CancellationToken>()).Returns([]);
        _read.GetHomeStatsAsync(Arg.Any<CancellationToken>()).Returns(new HomeStats(0, 0, 0, 0));
        _read.GetExtrasAsync(Arg.Any<IReadOnlyCollection<int>>(), Arg.Any<CancellationToken>())
            .Returns(new Dictionary<int, ListingExtras>());
        _categories.GetByListingIdsAsync(Arg.Any<IReadOnlyCollection<int>>(), Arg.Any<CancellationToken>())
            .Returns([]);
    }

    private static Listing Published(int id, string slug, decimal rating, int reviews)
    {
        var l = Listing.Create(slug, slug, "short", "https://x.io", 1, PricingType.Paid, "t",
            null, null, null, null, null, null, null, false, null);
        l.UpdateRatings(rating, rating, rating, rating, reviews);
        l.Approve("t");
        typeof(Entity).GetProperty("Id")!.SetValue(l, id);
        return l;
    }

    private static ListingExtras Extras(bool featured = false, params PlanItem[] plans) => new(
        new ListingAttributes(1, 1, null, null, featured, null), [], [], plans, [], [0, 0, 0, 0, 0]);

    private static PlanItem Plan(decimal? price, int period) => new(1, "p", price, period, false, [], false);

    [Fact]
    public async Task Category_page_unknown_slug_throws_KeyNotFound()
    {
        _read.GetCategoryBySlugAsync("nope", Arg.Any<CancellationToken>()).Returns((CategoryWithCount?)null);

        await Assert.ThrowsAsync<KeyNotFoundException>(() => _service.GetCategoryPageAsync("nope"));
    }

    [Fact]
    public async Task Category_page_leaders_are_only_leader_quadrant()
    {
        var cat = new CategoryWithCount(7, "CRM", "crm", null, "Sales", null, 1, 3);
        _read.GetCategoryBySlugAsync("crm", Arg.Any<CancellationToken>()).Returns(cat);
        // Star: high rating + many reviews => leader; Tiny: low rating, few reviews => niche.
        MapPoint[] points =
        [
            new(1, "star", "Star", "Sales", 4.9m, 500),
            new(2, "tiny", "Tiny", "Sales", 2.0m, 2),
            new(3, "mid", "Mid", "Sales", 4.9m, 2),
        ];
        _read.GetMapPointsAsync(7, Arg.Any<CancellationToken>()).Returns(points);
        _listings.GetByIdsAsync(Arg.Any<IReadOnlyCollection<int>>(), Arg.Any<CancellationToken>())
            .Returns(ci => ci.Arg<IReadOnlyCollection<int>>()
                .Select(id => Published(id, points[id - 1].Slug, points[id - 1].Rating, points[id - 1].ReviewCount)).ToList());

        var page = await _service.GetCategoryPageAsync("crm");

        Assert.All(page.Leaders, l => Assert.Equal("leader",
            page.Grid.Single(g => g.Id == l.Id).Quadrant));
        Assert.NotEmpty(page.Leaders);
        Assert.DoesNotContain(page.Leaders, l => l.Id == 2); // niche product never leads
        Assert.Equal(3, page.Stats.Products);
        Assert.Equal(504, page.Stats.Reviews);
        Assert.Equal(4.89m, page.Stats.AverageRating);
    }

    [Fact]
    public async Task Home_top_rated_excludes_listings_under_3_reviews()
    {
        var items = new List<Listing>
        {
            Published(1, "a", 4.9m, 2),
            Published(2, "b", 4.5m, 10),
            Published(3, "c", 4.0m, 3),
        };
        _listings.SearchAsync(Arg.Any<ListingSearchCriteria>(), Arg.Any<CancellationToken>())
            .Returns(new PagedResult<Listing>(items, 3, 1, 50));

        var home = await _service.GetHomeAsync();

        Assert.Equal([2, 3], home.TopRated.Select(l => l.Id));
    }

    [Fact]
    public async Task Starting_price_is_lowest_monthly_equivalent_ignoring_one_time_and_null()
    {
        var items = new List<Listing> { Published(1, "a", 4.9m, 5), Published(2, "b", 4.0m, 5) };
        _listings.SearchAsync(Arg.Any<ListingSearchCriteria>(), Arg.Any<CancellationToken>())
            .Returns(new PagedResult<Listing>(items, 2, 1, 50));
        _read.GetExtrasAsync(Arg.Any<IReadOnlyCollection<int>>(), Arg.Any<CancellationToken>())
            .Returns(new Dictionary<int, ListingExtras>
            {
                [1] = Extras(true, Plan(1200, 2), Plan(200, 1), Plan(5, 3), Plan(null, 1)),
                [2] = Extras(false, Plan(10, 3), Plan(null, 1)),
            });

        var home = await _service.GetHomeAsync();

        var a = home.TopRated.Single(l => l.Id == 1);
        var b = home.TopRated.Single(l => l.Id == 2);
        Assert.Equal(100m, a.StartingPriceInr);
        Assert.True(a.IsFeatured);
        Assert.Null(b.StartingPriceInr);
        Assert.False(b.IsFeatured);
    }

    [Fact]
    public async Task Alternatives_unknown_slug_throws_KeyNotFound()
    {
        _listings.GetBySlugAsync("nope", Arg.Any<CancellationToken>()).Returns((Listing?)null);

        await Assert.ThrowsAsync<KeyNotFoundException>(() => _service.GetAlternativesAsync("nope", 6));
    }

    [Fact]
    public async Task Alternatives_take_is_clamped()
    {
        var l = Published(1, "a", 4m, 5);
        _listings.GetBySlugAsync("a", Arg.Any<CancellationToken>()).Returns(l);
        _read.GetAlternativeIdsAsync(1, Arg.Any<int>(), Arg.Any<CancellationToken>()).Returns([]);

        await _service.GetAlternativesAsync("a", 99);
        await _service.GetAlternativesAsync("a", 0);

        await _read.Received(1).GetAlternativeIdsAsync(1, 12, Arg.Any<CancellationToken>());
        await _read.Received(1).GetAlternativeIdsAsync(1, 1, Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Home_groups_categories_in_repository_order_with_null_as_Other()
    {
        _read.GetCategoriesWithCountsAsync(Arg.Any<CancellationToken>()).Returns(
        [
            new CategoryWithCount(1, "CRM", "crm", null, "Sales", null, 1, 1),
            new CategoryWithCount(2, "Misc", "misc", null, null, null, 2, 1),
            new CategoryWithCount(3, "SDR", "sdr", null, "Sales", null, 3, 1),
        ]);
        _listings.SearchAsync(Arg.Any<ListingSearchCriteria>(), Arg.Any<CancellationToken>())
            .Returns(PagedResult<Listing>.Empty(1, 50));

        var home = await _service.GetHomeAsync();

        Assert.Equal(["Sales", "Other"], home.CategoryGroups.Select(g => g.Name));
        Assert.Equal(["crm", "sdr"], home.CategoryGroups[0].Categories.Select(c => c.Slug));
    }
}
