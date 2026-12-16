using Findly.Domain.Repositories;

namespace Findly.Application.Services;

public sealed record GridPoint(
    int Id,
    string Slug,
    string Name,
    decimal Satisfaction,
    decimal Presence,
    string Quadrant);

/// <summary>
/// Turns a category's products into quadrant points for the category grid.
/// Satisfaction is a Bayesian-adjusted rating scaled to 0-1; presence is
/// log-scaled review volume relative to the busiest product.
/// </summary>
public static class CategoryGridCalculator
{
    private const double DefaultPrior = 3.5;
    private const double PriorWeight = 5;

    public static IReadOnlyList<GridPoint> Compute(IReadOnlyList<MapPoint> points)
    {
        if (points.Count == 0)
        {
            return [];
        }

        var rated = points.Where(p => p.ReviewCount > 0).ToList();
        var prior = rated.Count > 0 ? rated.Average(p => (double)p.Rating) : DefaultPrior;

        var satisfaction = points
            .Select(p => ((((double)p.Rating * p.ReviewCount) + prior * PriorWeight)
                          / (p.ReviewCount + PriorWeight) - 1.0) / 4.0)
            .ToList();

        var rawPresence = points
            .Select(p => Math.Log(p.ReviewCount + 1.0))
            .ToList();
        var maxPresence = rawPresence.Max();
        var presence = rawPresence
            .Select(r => maxPresence == 0.0 ? 0.0 : r / maxPresence)
            .ToList();

        var satMedian = Median(satisfaction);
        var presMedian = Median(presence);

        var result = new List<GridPoint>(points.Count);
        for (var i = 0; i < points.Count; i++)
        {
            var highSat = satisfaction[i] >= satMedian;
            var highPres = presence[i] >= presMedian;
            var quadrant = (highSat, highPres) switch
            {
                (true, true) => "leader",
                (true, false) => "high-performer",
                (false, true) => "contender",
                _ => "niche",
            };
            var p = points[i];
            result.Add(new GridPoint(
                p.Id,
                p.Slug,
                p.Name,
                Round4(satisfaction[i]),
                Round4(presence[i]),
                quadrant));
        }

        return result;
    }

    private static double Median(IReadOnlyList<double> values)
    {
        var sorted = values.OrderBy(v => v).ToList();
        var mid = sorted.Count / 2;
        return sorted.Count % 2 == 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2.0;
    }

    private static decimal Round4(double value) =>
        Math.Round((decimal)value, 4, MidpointRounding.AwayFromZero);
}
