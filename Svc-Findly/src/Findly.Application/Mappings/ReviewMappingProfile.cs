using AutoMapper;
using Findly.Contracts.Responses;
using Findly.Domain.Entities;

namespace Findly.Application.Mappings;

public class ReviewMappingProfile : Profile
{
    public ReviewMappingProfile()
    {
        CreateMap<Review, ReviewResponse>();
    }
}
