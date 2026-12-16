using Findly.Contracts.Requests;
using FluentValidation;

namespace Findly.Contracts.Validators;

public class CreateLeadRequestValidator : AbstractValidator<CreateLeadRequest>
{
    public CreateLeadRequestValidator()
    {
        RuleFor(x => x.LeadType)
            .IsInEnum();

        RuleFor(x => x.FullName)
            .NotEmpty()
            .MaximumLength(200);

        RuleFor(x => x.BusinessEmail)
            .NotEmpty()
            .EmailAddress()
            .MaximumLength(255);

        RuleFor(x => x.Phone)
            .Must(Common.PhoneNumber.IsValid)
            .When(x => !string.IsNullOrWhiteSpace(x.Phone))
            .WithMessage("Phone number format is not valid.");

        RuleFor(x => x.Company)
            .MaximumLength(200);

        RuleFor(x => x.CompanySize)
            .GreaterThan(0)
            .When(x => x.CompanySize.HasValue);

        RuleFor(x => x.Message)
            .MaximumLength(2000);
    }
}
