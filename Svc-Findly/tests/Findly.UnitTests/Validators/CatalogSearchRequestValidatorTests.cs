using Findly.Contracts.Requests;
using Findly.Contracts.Validators;

namespace Findly.UnitTests.Validators;

public class CatalogSearchRequestValidatorTests
{
    private readonly CatalogSearchRequestValidator _validator = new();

    [Fact]
    public void Min_price_above_max_fails()
    {
        var result = _validator.Validate(new CatalogSearchRequest { MinPrice = 500, MaxPrice = 100 });

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.ErrorMessage == "Minimum price cannot exceed maximum price.");
    }

    [Fact]
    public void Negative_prices_fail()
    {
        Assert.False(_validator.Validate(new CatalogSearchRequest { MinPrice = -1 }).IsValid);
        Assert.False(_validator.Validate(new CatalogSearchRequest { MaxPrice = -1 }).IsValid);
    }

    [Fact]
    public void Valid_range_and_equal_bounds_pass()
    {
        Assert.True(_validator.Validate(new CatalogSearchRequest { MinPrice = 0, MaxPrice = 100 }).IsValid);
        Assert.True(_validator.Validate(new CatalogSearchRequest { MinPrice = 100, MaxPrice = 100 }).IsValid);
        Assert.True(_validator.Validate(new CatalogSearchRequest { MinPrice = 100 }).IsValid);
    }
}
