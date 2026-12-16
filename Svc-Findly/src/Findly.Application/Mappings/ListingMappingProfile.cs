using AutoMapper;
using Findly.Domain.Entities;
using Findly.Contracts.Responses;

namespace Findly.Application.Mappings;

public class ListingMappingProfile : Profile
{
    public ListingMappingProfile()
    {
        CreateMap<Listing, ListingResponse>();
    }
}
