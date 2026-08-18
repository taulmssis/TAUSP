using System.ComponentModel.DataAnnotations;

namespace TAUPortal.Dtos.Assignment
{
    public record AssignmentCreateDto(
        [Required] int AssessmentId,
        string? Description,
        DateTime Deadline,
        bool AllowLateSubmission,
        bool AllowResubmission
        );
}
