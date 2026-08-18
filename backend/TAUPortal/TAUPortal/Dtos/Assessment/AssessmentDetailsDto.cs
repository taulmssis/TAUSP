using TAUPortal.Models.Enums;

namespace TAUPortal.Dtos.Assignment
{
    public record AssessmentDetailsDto(
        int AssessmentId,
        int SectionId,
        string Title,
        decimal Weight,
        AssessmentType Type,
        DateTime ScheduledStart,
        DateTime ScheduledEnd
    );
        
}
