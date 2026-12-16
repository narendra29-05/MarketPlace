using System.Net;
using System.Text.Json;

namespace Findly.IntegrationTests;

[Collection("api")]
public class CatalogTests
{
    private readonly ApiFactory _factory;

    public CatalogTests(ApiFactory factory) => _factory = factory;

    [Fact]
    public async Task Categories_are_public_and_seeded()
    {
        var client = _factory.CreateClient();

        var response = await client.GetAsync("/api/v1/catalog/categories");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var json = await response.ReadJsonAsync();
        Assert.True(json.GetArrayLength() >= 12);
    }

    [Fact]
    public async Task Seeded_catalog_is_rich()
    {
        var client = _factory.CreateClient();

        var response = await client.GetAsync("/api/v1/catalog/listings?pageSize=50");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var json = await response.ReadJsonAsync();
        Assert.True(json.GetProperty("totalCount").GetInt32() >= 60);
    }

    [Fact]
    public async Task Search_is_public_and_paged()
    {
        var client = _factory.CreateClient();

        var response = await client.GetAsync("/api/v1/catalog/listings?page=1&pageSize=5");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var json = await response.ReadJsonAsync();
        Assert.True(json.TryGetProperty("totalCount", out _));
        Assert.True(json.TryGetProperty("items", out _));
    }

    [Fact]
    public async Task Compare_with_single_id_is_bad_request()
    {
        var client = _factory.CreateClient();

        var response = await client.GetAsync("/api/v1/catalog/compare?ids=1");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Oversized_page_size_is_rejected()
    {
        var client = _factory.CreateClient();

        var response = await client.GetAsync("/api/v1/catalog/listings?pageSize=500");

        Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
    }

    [Fact]
    public async Task Unknown_slug_is_404_problem_details()
    {
        var client = _factory.CreateClient();

        var response = await client.GetAsync("/api/v1/catalog/listings/definitely-not-a-slug");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }

    private async Task<JsonElement> GetJson(string url, HttpStatusCode expected = HttpStatusCode.OK)
    {
        var response = await _factory.CreateClient().GetAsync(url);
        Assert.Equal(expected, response.StatusCode);
        return await response.ReadJsonAsync();
    }

    [Fact]
    public async Task Home_returns_stats_map_and_groups()
    {
        var json = await GetJson("/api/v1/catalog/home");

        Assert.True(json.GetProperty("stats").GetProperty("products").GetInt32() >= 60);
        var featured = json.GetProperty("featured");
        Assert.InRange(featured.GetArrayLength(), 1, 6);
        var topRated = json.GetProperty("topRated");
        Assert.InRange(topRated.GetArrayLength(), 1, 8);
        foreach (var t in topRated.EnumerateArray())
            Assert.True(t.GetProperty("reviewCount").GetInt32() >= 3);
        Assert.True(json.GetProperty("categoryGroups").GetArrayLength() >= 2);
        Assert.True(json.GetProperty("categoryGroups")[0].GetProperty("categories").GetArrayLength() >= 1);
        Assert.True(json.GetProperty("mapPoints").GetArrayLength() >= 60);
        Assert.True(featured[0].TryGetProperty("startingPriceInr", out _));
        Assert.True(featured[0].GetProperty("isFeatured").GetBoolean());
    }

    [Fact]
    public async Task Category_page_returns_grid()
    {
        var json = await GetJson("/api/v1/catalog/categories/crm");

        Assert.Equal("crm", json.GetProperty("category").GetProperty("slug").GetString());
        var grid = json.GetProperty("grid");
        Assert.True(grid.GetArrayLength() > 0);
        Assert.Equal(grid.GetArrayLength(), json.GetProperty("stats").GetProperty("products").GetInt32());
        Assert.True(json.GetProperty("stats").GetProperty("averageRating").GetDecimal() > 0);
        var quadrants = new[] { "leader", "high-performer", "contender", "niche" };
        foreach (var g in grid.EnumerateArray())
            Assert.Contains(g.GetProperty("quadrant").GetString(), quadrants);
        var leaders = json.GetProperty("leaders");
        Assert.InRange(leaders.GetArrayLength(), 0, 5);
        var leaderIds = grid.EnumerateArray()
            .Where(g => g.GetProperty("quadrant").GetString() == "leader")
            .Select(g => g.GetProperty("id").GetInt32()).ToHashSet();
        foreach (var l in leaders.EnumerateArray())
            Assert.Contains(l.GetProperty("id").GetInt32(), leaderIds);
        Assert.Equal(Math.Min(5, leaderIds.Count), leaders.GetArrayLength());
    }

    [Fact]
    public async Task Category_page_unknown_is_404()
    {
        await GetJson("/api/v1/catalog/categories/no-such-category", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Categories_list_includes_group_icon_and_count()
    {
        var json = await GetJson("/api/v1/catalog/categories");

        var first = json[0];
        Assert.True(first.TryGetProperty("groupName", out _));
        Assert.True(first.TryGetProperty("icon", out _));
        Assert.True(first.TryGetProperty("iconUrl", out _));
        Assert.Contains(json.EnumerateArray(), c => c.GetProperty("productCount").GetInt32() > 0);
    }

    private async Task<string> AnySlug()
    {
        var list = await GetJson("/api/v1/catalog/listings?pageSize=1");
        return list.GetProperty("items")[0].GetProperty("slug").GetString()!;
    }

    [Fact]
    public async Task Listing_detail_includes_plans_and_distribution()
    {
        var slug = await AnySlug();

        var json = await GetJson($"/api/v1/catalog/listings/{slug}");

        Assert.True(json.GetProperty("plans").GetArrayLength() > 0);
        Assert.Equal(5, json.GetProperty("ratingDistribution").GetArrayLength());
        Assert.True(json.GetProperty("features").GetArrayLength() > 0);
        Assert.True(json.GetProperty("media").GetArrayLength() > 0);
        Assert.Equal(JsonValueKind.Array, json.GetProperty("integrations").ValueKind);
        Assert.True(json.GetProperty("attributes").TryGetProperty("deployment", out _));
        Assert.True(json.TryGetProperty("startingPriceInr", out _));
    }

    [Fact]
    public async Task Alternatives_exclude_self()
    {
        var slug = await AnySlug();
        var self = (await GetJson($"/api/v1/catalog/listings/{slug}")).GetProperty("id").GetInt32();

        var json = await GetJson($"/api/v1/catalog/listings/{slug}/alternatives?take=4");

        Assert.InRange(json.GetArrayLength(), 1, 4);
        Assert.DoesNotContain(json.EnumerateArray(), a => a.GetProperty("id").GetInt32() == self);
    }

    [Fact]
    public async Task Alternatives_unknown_slug_is_404()
    {
        await GetJson("/api/v1/catalog/listings/no-such-listing/alternatives", HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Search_returns_facets()
    {
        var json = await GetJson("/api/v1/catalog/listings?pageSize=5");

        var facets = json.GetProperty("facets");
        Assert.True(facets.GetProperty("categories").GetArrayLength() > 0);
        Assert.Equal(4, facets.GetProperty("pricing").GetArrayLength());
        Assert.True(facets.TryGetProperty("deployment", out _));
        Assert.True(facets.TryGetProperty("companySize", out _));
    }

    [Fact]
    public async Task Search_no_match_returns_empty_items_with_facets()
    {
        var json = await GetJson("/api/v1/catalog/listings?search=zzzqqqxxxnomatch");

        Assert.Equal(0, json.GetProperty("items").GetArrayLength());
        Assert.Equal(0, json.GetProperty("totalCount").GetInt32());
        Assert.Equal(JsonValueKind.Array, json.GetProperty("facets").GetProperty("categories").ValueKind);
    }

    [Fact]
    public async Task Repeated_categorySlugs_bind_to_list()
    {
        var one = await GetJson("/api/v1/catalog/listings?categorySlugs=crm&pageSize=1");
        var two = await GetJson("/api/v1/catalog/listings?categorySlugs=crm&categorySlugs=help-desk&pageSize=1");
        var other = await GetJson("/api/v1/catalog/listings?categorySlugs=help-desk&pageSize=1");

        Assert.True(one.GetProperty("totalCount").GetInt32() > 0);
        Assert.True(other.GetProperty("totalCount").GetInt32() > 0);
        Assert.True(two.GetProperty("totalCount").GetInt32() > one.GetProperty("totalCount").GetInt32());
    }

    [Fact]
    public async Task Featured_filter_returns_only_featured()
    {
        var json = await GetJson("/api/v1/catalog/listings?featured=true&pageSize=50");

        Assert.True(json.GetProperty("totalCount").GetInt32() > 0);
        Assert.True(json.GetProperty("totalCount").GetInt32() < 60);
        foreach (var i in json.GetProperty("items").EnumerateArray())
            Assert.True(i.GetProperty("isFeatured").GetBoolean());
    }

    [Fact]
    public async Task Compare_includes_plans_features_and_attributes()
    {
        var list = await GetJson("/api/v1/catalog/listings?pageSize=2");
        var ids = string.Join(",", list.GetProperty("items").EnumerateArray().Select(i => i.GetProperty("id").GetInt32()));

        var json = await GetJson($"/api/v1/catalog/compare?ids={ids}");

        var first = json.GetProperty("listings")[0];
        Assert.True(first.GetProperty("plans").GetArrayLength() > 0);
        Assert.True(first.GetProperty("features").GetArrayLength() > 0);
        Assert.True(first.GetProperty("attributes").TryGetProperty("deployment", out _));
    }

    [Fact]
    public async Task Price_range_inverted_is_422()
    {
        await GetJson("/api/v1/catalog/listings?minPrice=500&maxPrice=100", HttpStatusCode.UnprocessableEntity);
    }
}
