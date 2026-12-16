using AutoMapper;
using Findly.Application;
using Findly.Application.Services;
using Findly.Contracts.Requests;
using Findly.Domain.Entities;
using Findly.Domain.Enums;
using Findly.Domain.Repositories;
using Microsoft.Extensions.Logging.Abstractions;
using NSubstitute;

namespace Findly.UnitTests.Services;

public class ListingServiceTests
{
    private readonly IListingRepository _listingRepository = Substitute.For<IListingRepository>();
    private readonly IVendorRepository _vendorRepository = Substitute.For<IVendorRepository>();
    private readonly ICategoryRepository _categoryRepository = Substitute.For<ICategoryRepository>();
    private readonly IUserRepository _userRepository = Substitute.For<IUserRepository>();
    private readonly ListingService _service;

    public ListingServiceTests()
    {
        var mapper = new MapperConfiguration(
            cfg => cfg.AddMaps(typeof(ApplicationModule).Assembly),
            NullLoggerFactory.Instance).CreateMapper();

        // The fixed local identity resolves its vendor from the seeded Users row.
        var owner = User.Create("Findly", "Admin", LocalIdentity.Email, "hash", UserRole.Admin, "t");
        owner.LinkVendor(1, "t");
        _userRepository.GetByIdAsync(LocalIdentity.UserId, Arg.Any<CancellationToken>()).Returns(owner);

        _service = new ListingService(
            _listingRepository, _vendorRepository, _categoryRepository, _userRepository, mapper);
    }

    private static Vendor NewVendor(bool verified)
    {
        var vendor = Vendor.Create(
            "Vera", "Vendor", "vera@acme.io", "+14155550101", "Acme", 50, "t",
            Industry.ITAndSoftwareServices, "1 Main St", "", "Austin", "TX", "USA", "73301");
        if (verified) vendor.Verify("admin");
        return vendor;
    }

    private static CreateListingRequest Request() => new()
    {
        Name = "AcmeCRM",
        Slug = "acme-crm",
        ShortDescription = "CRM",
        WebsiteUrl = "https://acme.io",
        PricingType = PricingType.Paid,
        CategoryIds = [1]
    };

    [Fact]
    public async Task Create_requires_verified_vendor()
    {
        _vendorRepository.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(NewVendor(verified: false));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _service.CreateAsync(Request()));
    }

    [Fact]
    public async Task Create_without_vendor_profile_throws()
    {
        var buyer = User.Create("Bob", "Buyer", "bob@corp.io", "hash", UserRole.Buyer, "t");
        _userRepository.GetByIdAsync(LocalIdentity.UserId, Arg.Any<CancellationToken>()).Returns(buyer);

        await Assert.ThrowsAsync<InvalidOperationException>(() => _service.CreateAsync(Request()));
    }

    [Fact]
    public async Task Create_rejects_unknown_category_ids()
    {
        _vendorRepository.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(NewVendor(verified: true));
        _categoryRepository.GetByIdsAsync(Arg.Any<IReadOnlyCollection<int>>(), Arg.Any<CancellationToken>())
            .Returns([]);

        await Assert.ThrowsAsync<ArgumentException>(() => _service.CreateAsync(Request()));
    }

    [Fact]
    public async Task Archive_sets_status_archived()
    {
        var listing = Listing.Create(
            "Other", "other", "d", "https://o.io", vendorId: 99, PricingType.Free, "t",
            null, null, null, null, null, null, null, false, null);
        listing.Approve("admin");
        _listingRepository.GetByIdAsync(3, Arg.Any<CancellationToken>()).Returns(listing);

        var response = await _service.ArchiveAsync(3);

        Assert.Equal(ListingStatus.Archived, response.Status);
    }

    [Fact]
    public async Task Delete_of_missing_listing_throws_not_found()
    {
        _listingRepository.DeleteAsync(99, Arg.Any<CancellationToken>()).Returns(false);

        await Assert.ThrowsAsync<KeyNotFoundException>(() => _service.DeleteAsync(99));
    }
}
