namespace TAUPortal.Dtos.Assignments
{
    public record AssignmentUpdateDto(
        string? Description,
        DateTime? Deadline,
        bool? AllowLateSubmission,
        bool? AllowResubmission
        ); 
}
