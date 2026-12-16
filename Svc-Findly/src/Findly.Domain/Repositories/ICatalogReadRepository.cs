namespace Findly.Domain.Repositories;

public interface ICatalogReadRepository
{
    Task<HomeStats> GetHomeStatsAsync(CancellationToken ct);
    Task<IReadOnlyList<MapPoint>> GetMapPointsAsync(int? categoryId, CancellationToken ct);
    Task<IReadOnlyList<CategoryWithCount>> GetCategoriesWithCountsAsync(CancellationToken ct);
    Task<CategoryWithCount?> GetCategoryBySlugAsync(string slug, CancellationToken ct);
    Task<IReadOnlyList<int>> GetFeaturedListingIdsAsync(int take, CancellationToken ct);
    Task<ListingExtras> GetExtrasAsync(int listingId, CancellationToken ct);
    Task<IReadOnlyDictionary<int, ListingExtras>> GetExtrasAsync(IReadOnlyCollection<int> listingIds, CancellationToken ct);
    Task<IReadOnlyList<int>> GetAlternativeIdsAsync(int listingId, int take, CancellationToken ct);
    Task<SearchFacets> GetFacetsAsync(ListingSearchCriteria criteria, CancellationToken ct);
}
