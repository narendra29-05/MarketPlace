using Findly.Domain.Enums;

namespace Findly.Contracts.Requests;

public class UpdateLeadStatusRequest
{
    public LeadStatus Status { get; set; }
}
