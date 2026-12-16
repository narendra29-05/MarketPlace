using AutoMapper;
using Findly.Contracts.Responses;
using Findly.Domain.Entities;

namespace Findly.Application.Mappings;

public class CategoryMappingProfile : Profile
{
    public CategoryMappingProfile()
    {
        CreateMap<Category, CategoryResponse>();
    }
}
