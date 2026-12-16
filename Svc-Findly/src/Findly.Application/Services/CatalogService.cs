using AutoMapper;
using Findly.Application.Interfaces;
using Findly.Application.Mappings;
using Findly.Contracts.Requests;
using Findly.Contracts.Responses;
using Findly.Contracts.Common;
using Findly.Domain.Entities;
using Findly.Domain.Enums;
using Findly.Domain.Repositories;

namespace Findly.Application.Services;

public class CatalogService : ICatalogService
{
    private readonly IListingRepository _listingRepository;
    private readonly ICategoryRepository _categoryRepository;
    private readonly IVendorRepository _vendorRepository;
    private readonly IReviewRepository _reviewRepository;
    private readonly ICatalogReadRepository _catalogRead;
    private readonly IMapper _mapper;

    public CatalogService(
        IListingRepository listingRepository,
        ICategoryRepository categoryRepository,
        IVendorRepository vendorRepository,
        IReviewRepository reviewRepository,
        ICatalogReadRepository catalogRead,
        IMapper mapper)
    {
        _listingRepository = listingRepository;
        _categoryRepository = categoryRepository;
        _vendorRepository = vendorRepository;
        _reviewRepository = reviewRepository;
        _catalogRead = catalogRead;
        _mapper = mapper;
    }

    public async Task<CatalogSearchResponse> SearchAsync(CatalogSearchRequest request, CancellationToken cancellationToken = default)
    {
        var slugs = request.CategorySlugs?
            .Where(x => !string.IsNullOrWhiteSpace(x))
            .Select(x => x.Trim())
            .Distinct()
            .ToList();

        var criteria = new ListingSearchCriteria(
            request.Search,
            request.CategoryId,
            request.CategorySlug,
            request.PricingType,
            request.MinRating,
            request.HasFreeTrial,
            request.SortBy,
            Math.Max(1, request.Page),
            Math.Clamp(request.PageSize, 1, 50),
            slugs is { Count: > 0 } ? slugs : null,
            request.MinPrice,
            request.MaxPrice,
            request.Deployment,
            request.CompanySize,
            request.Featured);

        var result = await _listingRepository.SearchAsync(criteria, cancellationToken);
        var facets = await _catalogRead.GetFacetsAsync(criteria, cancellationToken);

        return new CatalogSearchResponse
        {
            Items = await ToSummariesAsync(result.Items, cancellationToken),
            TotalCount = result.TotalCount,
            Page = result.Page,
            PageSize = result.PageSize,
            Facets = facets
        };
    }

    public async Task<ListingDetailResponse> GetBySlugAsync(string slug, CancellationToken cancellationToken = default)
    {
        var listing = await GetPublishedListingBySlugAsync(slug, cancellationToken);

        var response = _mapper.Map<ListingDetailResponse>(listing);

        var vendor = await _vendorRepository.GetByIdAsync(listing.VendorId, cancellationToken);
        response.VendorCompanyName = vendor?.CompanyName;

        response.Categories = _mapper.Map<List<CategoryResponse>>(
            await _categoryRepository.GetByListingIdAsync(listing.Id, cancellationToken));

        var extras = await _catalogRead.GetExtrasAsync(listing.Id, cancellationToken);
        response.StartingPriceInr = StartingPriceInr(extras);
        response.IsFeatured = extras.Attributes.IsFeatured;
        response.Attributes = extras.Attributes;
        response.Media = [.. extras.Media];
        response.Features = [.. extras.Features];
        response.Plans = [.. extras.Plans];
        response.Integrations = [.. extras.Integrations];
        response.RatingDistribution = [.. extras.RatingDistribution];

        return response;
    }

    public async Task<PagedResponse<ReviewResponse>> GetReviewsAsync(string slug, int page, int pageSize, CancellationToken cancellationToken = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);

        var listing = await GetPublishedListingBySlugAsync(slug, cancellationToken);

        var result = await _reviewRepository.GetByListingAsync(
            listing.Id, ReviewStatus.Approved, page, pageSize, cancellationToken);

        return result.ToPagedResponse<Review, ReviewResponse>(_mapper);
    }

    public async Task<CompareResponse> CompareAsync(IReadOnlyCollection<int> listingIds, CancellationToken cancellationToken = default)
    {
        var distinctIds = listingIds.Distinct().ToList();

        if (distinctIds.Count is < 2 or > 4)
            throw new ArgumentException("Provide between 2 and 4 distinct listing ids to compare.");

        var listings = (await _listingRepository.GetByIdsAsync(distinctIds, cancellationToken))
            .Where(l => l.Status == ListingStatus.Published)
            .ToList();

        if (listings.Count != distinctIds.Count)
            throw new ArgumentException("All listings to compare must exist and be published.");

        var categoriesByListing = await GetCategoriesByListingAsync(distinctIds, cancellationToken);

        var extrasById = await _catalogRead.GetExtrasAsync(distinctIds, cancellationToken);

        var items = listings
            .Select(listing =>
            {
                var item = _mapper.Map<CompareItemResponse>(listing);
                if (categoriesByListing.TryGetValue(listing.Id, out var categories))
                    item.Categories = categories;
                if (extrasById.TryGetValue(listing.Id, out var extras))
                {
                    item.StartingPriceInr = StartingPriceInr(extras);
                    item.IsFeatured = extras.Attributes.IsFeatured;
                    item.Attributes = extras.Attributes;
                    item.Plans = [.. extras.Plans];
                    item.Features = [.. extras.Features];
                }
                return item;
            })
            .ToList();

        return new CompareResponse { Listings = items };
    }

    public async Task<CatalogHomeResponse> GetHomeAsync(CancellationToken cancellationToken = default)
    {
        var stats = await _catalogRead.GetHomeStatsAsync(cancellationToken);
        var mapPoints = await _catalogRead.GetMapPointsAsync(null, cancellationToken);
        var categories = await _catalogRead.GetCategoriesWithCountsAsync(cancellationToken);

        var featuredIds = await _catalogRead.GetFeaturedListingIdsAsync(6, cancellationToken);
        var featured = await ToSummariesAsync(await GetPublishedInOrderAsync(featuredIds, cancellationToken), cancellationToken);

        var rated = await _listingRepository.SearchAsync(
            new ListingSearchCriteria(null, null, null, null, null, null, ListingSortBy.Rating, 1, 50),
            cancellationToken);
        var topRated = await ToSummariesAsync(
            rated.Items.Where(l => l.ReviewCount >= 3).Take(8).ToList(), cancellationToken);

        var groups = categories
            .GroupBy(c => string.IsNullOrWhiteSpace(c.GroupName) ? "Other" : c.GroupName)
            .Select(g => new CategoryGroupResponse { Name = g.Key, Categories = g.ToList() })
            .ToList();

        return new CatalogHomeResponse
        {
            Stats = stats,
            Featured = featured,
            TopRated = topRated,
            CategoryGroups = groups,
            MapPoints = [.. mapPoints]
        };
    }

    public async Task<CategoryPageResponse> GetCategoryPageAsync(string slug, CancellationToken cancellationToken = default)
    {
        var category = await _catalogRead.GetCategoryBySlugAsync(slug, cancellationToken)
            ?? throw new KeyNotFoundException($"Category '{slug}' not found.");

        var points = await _catalogRead.GetMapPointsAsync(category.Id, cancellationToken);
        var grid = CategoryGridCalculator.Compute(points);

        var reviews = points.Sum(p => p.ReviewCount);
        var withReviews = points.Where(p => p.ReviewCount > 0).ToList();
        var averageRating = withReviews.Count == 0
            ? 0m
            : Math.Round(withReviews.Sum(p => p.Rating * p.ReviewCount) / withReviews.Sum(p => p.ReviewCount), 2);

        var leaderIds = grid
            .Where(g => g.Quadrant == "leader")
            .OrderByDescending(g => g.Satisfaction)
            .Take(5)
            .Select(g => g.Id)
            .ToList();
        var leaders = await ToSummariesAsync(await GetPublishedInOrderAsync(leaderIds, cancellationToken), cancellationToken);

        return new CategoryPageResponse
        {
            Category = category,
            Stats = new CategoryStatsResponse { Products = grid.Count, Reviews = reviews, AverageRating = averageRating },
            Grid = grid.Select(g => new GridPointResponse
            {
                Id = g.Id, Slug = g.Slug, Name = g.Name,
                Satisfaction = g.Satisfaction, Presence = g.Presence, Quadrant = g.Quadrant
            }).ToList(),
            Leaders = leaders
        };
    }

    public async Task<IReadOnlyList<ListingSummaryResponse>> GetAlternativesAsync(string slug, int take, CancellationToken cancellationToken = default)
    {
        var listing = await GetPublishedListingBySlugAsync(slug, cancellationToken);
        var ids = await _catalogRead.GetAlternativeIdsAsync(listing.Id, Math.Clamp(take, 1, 12), cancellationToken);
        return await ToSummariesAsync(
            (await GetPublishedInOrderAsync(ids, cancellationToken)).Where(l => l.Id != listing.Id).ToList(),
            cancellationToken);
    }

    public async Task<IReadOnlyList<CategoryResponse>> GetCategoriesAsync(CancellationToken cancellationToken = default)
    {
        var categories = await _categoryRepository.GetAllAsync(includeInactive: false, cancellationToken);
        var response = _mapper.Map<List<CategoryResponse>>(categories);

        var counts = (await _catalogRead.GetCategoriesWithCountsAsync(cancellationToken)).ToDictionary(c => c.Id);
        foreach (var item in response)
        {
            if (!counts.TryGetValue(item.Id, out var c)) continue;
            item.GroupName = c.GroupName;
            item.Icon = c.Icon;
            item.ProductCount = c.ProductCount;
        }

        return response;
    }

    // =========================================================================
    // Helpers
    // =========================================================================

    private async Task<Listing> GetPublishedListingBySlugAsync(string slug, CancellationToken cancellationToken)
    {
        var listing = await _listingRepository.GetBySlugAsync(slug, cancellationToken);
        if (listing is null || listing.Status != ListingStatus.Published)
            throw new KeyNotFoundException($"Listing '{slug}' not found.");

        return listing;
    }

    private async Task<List<Listing>> GetPublishedInOrderAsync(IReadOnlyCollection<int> ids, CancellationToken cancellationToken)
    {
        if (ids.Count == 0)
            return [];

        var byId = (await _listingRepository.GetByIdsAsync(ids, cancellationToken))
            .Where(l => l.Status == ListingStatus.Published)
            .ToDictionary(l => l.Id);

        return ids.Where(byId.ContainsKey).Select(id => byId[id]).ToList();
    }

    private async Task<List<ListingSummaryResponse>> ToSummariesAsync(
        IReadOnlyCollection<Listing> listings, CancellationToken cancellationToken)
    {
        var items = _mapper.Map<List<ListingSummaryResponse>>(listings);
        if (items.Count == 0)
            return items;

        var ids = items.Select(i => i.Id).ToList();
        var categoriesByListing = await GetCategoriesByListingAsync(ids, cancellationToken);
        var extrasById = await _catalogRead.GetExtrasAsync(ids, cancellationToken);

        foreach (var item in items)
        {
            if (categoriesByListing.TryGetValue(item.Id, out var categories))
                item.Categories = categories;
            if (extrasById.TryGetValue(item.Id, out var extras))
            {
                item.StartingPriceInr = StartingPriceInr(extras);
                item.IsFeatured = extras.Attributes.IsFeatured;
            }
        }

        return items;
    }

    /// <summary>Lowest monthly-equivalent plan price: monthly = price, annual = price/12, one-time ignored.</summary>
    private static decimal? StartingPriceInr(ListingExtras extras)
    {
        decimal? best = null;
        foreach (var plan in extras.Plans)
        {
            if (plan.PriceInr is not { } price) continue;
            decimal? monthly = plan.BillingPeriod switch
            {
                1 => price,
                2 => Math.Round(price / 12m, 2),
                _ => null
            };
            if (monthly is { } m && (best is null || m < best))
                best = m;
        }
        return best;
    }

    private async Task<Dictionary<int, List<CategoryResponse>>> GetCategoriesByListingAsync(
        IReadOnlyCollection<int> listingIds, CancellationToken cancellationToken)
    {
        if (listingIds.Count == 0)
            return [];

        var links = await _categoryRepository.GetByListingIdsAsync(listingIds, cancellationToken);

        return links
            .GroupBy(l => l.ListingId)
            .ToDictionary(g => g.Key, g => _mapper.Map<List<CategoryResponse>>(g.Select(l => l.Category).ToList()));
    }
}
