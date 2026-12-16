using Findly.Application.Services;
using Findly.Domain.Repositories;

namespace Findly.UnitTests.Services;

public class CategoryGridCalculatorTests
{
    private static MapPoint Point(int id, string name, decimal rating, int reviews) =>
        new(id, $"p{id}", name, "CRM", rating, reviews);

    // Four points that land one in each quadrant:
    // Star (4.9 / 500) leader, HighFew (4.9 / 2) high-performer,
    // LowMany (2.0 / 500) contender, Low (2.0 / 2) niche.
    private static IReadOnlyList<MapPoint> QuadrantFixture() =>
    [
        Point(1, "Star", 4.9m, 500),
        Point(2, "HighFew", 4.9m, 2),
        Point(3, "LowMany", 2.0m, 500),
        Point(4, "Low", 2.0m, 2),
    ];

    private static GridPoint Find(IReadOnlyList<GridPoint> grid, string slug) =>
        grid.Single(g => g.Slug == slug);

    [Fact]
    public void Empty_input_returns_empty()
    {
        var grid = CategoryGridCalculator.Compute([]);

        Assert.Empty(grid);
    }

    [Fact]
    public void Single_point_is_leader_with_presence_1_or_0()
    {
        // No reviews: presence is 0, and the single point is >= its own medians.
        var grid = CategoryGridCalculator.Compute([Point(1, "Solo", 0m, 0)]);

        var only = Assert.Single(grid);
        Assert.Equal(0m, only.Presence);
        Assert.Equal("leader", only.Quadrant);
    }

    [Fact]
    public void High_rating_many_reviews_is_leader()
    {
        var grid = CategoryGridCalculator.Compute(QuadrantFixture());

        Assert.Equal("leader", Find(grid, "p1").Quadrant);
    }

    [Fact]
    public void High_rating_few_reviews_is_high_performer()
    {
        var grid = CategoryGridCalculator.Compute(QuadrantFixture());

        Assert.Equal("high-performer", Find(grid, "p2").Quadrant);
    }

    [Fact]
    public void Low_rating_many_reviews_is_contender()
    {
        var grid = CategoryGridCalculator.Compute(QuadrantFixture());

        Assert.Equal("contender", Find(grid, "p3").Quadrant);
    }

    [Fact]
    public void Bayesian_pulls_single_5_star_below_many_4_8_star()
    {
        // Prior C is the mean of the three rated points (about 4.27), which
        // pulls the single 5-star review well below the 40-review 4.8 average.
        IReadOnlyList<MapPoint> points =
        [
            Point(1, "FiveStarOnce", 5.0m, 1),
            Point(2, "FourEightMany", 4.8m, 40),
            Point(3, "ThreeTen", 3.0m, 10),
        ];

        var grid = CategoryGridCalculator.Compute(points);

        Assert.True(
            Find(grid, "p1").Satisfaction < Find(grid, "p2").Satisfaction);
    }
}
