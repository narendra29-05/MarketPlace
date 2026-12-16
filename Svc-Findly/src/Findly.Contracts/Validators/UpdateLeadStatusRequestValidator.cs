using Findly.Contracts.Requests;
using FluentValidation;

namespace Findly.Contracts.Validators;

public class UpdateLeadStatusRequestValidator : AbstractValidator<UpdateLeadStatusRequest>
{
    public UpdateLeadStatusRequestValidator()
    {
        RuleFor(x => x.Status)
            .IsInEnum();
    }
}
