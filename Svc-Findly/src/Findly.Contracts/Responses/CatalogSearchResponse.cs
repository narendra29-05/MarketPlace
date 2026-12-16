using Findly.Contracts.Common;
using Findly.Domain.Repositories;

namespace Findly.Contracts.Responses;

public class CatalogSearchResponse : PagedResponse<ListingSummaryResponse>
{
    public SearchFacets Facets { get; set; } = new([], [], [], []);
}
