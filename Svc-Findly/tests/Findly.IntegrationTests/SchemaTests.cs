using Dapper;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Findly.IntegrationTests;

[Collection("api")]
public class SchemaTests
{
    private readonly ApiFactory _factory;

    public SchemaTests(ApiFactory factory) => _factory = factory;

    [Fact]
    public async Task Enrichment_tables_exist()
    {
        var cs = _factory.Services.GetRequiredService<IConfiguration>().GetConnectionString("DefaultConnection");
        await using var conn = new SqlConnection(cs);

        var tables = (await conn.QueryAsync<string>(
            "SELECT t.name FROM sys.tables t WHERE t.schema_id = SCHEMA_ID('fin')")).ToHashSet();

        Assert.Contains("ListingMedia", tables);
        Assert.Contains("ListingFeatures", tables);
        Assert.Contains("PricingPlans", tables);
        Assert.Contains("ListingIntegrations", tables);

        var col = await conn.ExecuteScalarAsync<int?>("SELECT COL_LENGTH('fin.Listings','Deployment')");
        Assert.NotNull(col);
    }
}
