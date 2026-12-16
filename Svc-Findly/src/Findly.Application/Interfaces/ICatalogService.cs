using Findly.Contracts.Requests;
using Findly.Contracts.Responses;
using Findly.Contracts.Common;

namespace Findly.Application.Interfaces;

public interface ICatalogService
{
    Task<CatalogSearchResponse> SearchAsync(CatalogSearchRequest request, CancellationToken cancellationToken = default);
    Task<ListingDetailResponse> GetBySlugAsync(string slug, CancellationToken cancellationToken = default);
    Task<PagedResponse<ReviewResponse>> GetReviewsAsync(string slug, int page, int pageSize, CancellationToken cancellationToken = default);
    Task<CompareResponse> CompareAsync(IReadOnlyCollection<int> listingIds, CancellationToken cancellationToken = default);
    Task<CatalogHomeResponse> GetHomeAsync(CancellationToken cancellationToken = default);
    Task<CategoryPageResponse> GetCategoryPageAsync(string slug, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<ListingSummaryResponse>> GetAlternativesAsync(string slug, int take, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<CategoryResponse>> GetCategoriesAsync(CancellationToken cancellationToken = default);
}
