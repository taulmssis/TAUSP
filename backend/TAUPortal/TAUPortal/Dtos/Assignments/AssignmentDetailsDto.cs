namespace TAUPortal.Dtos.Assignments
{
    public record AssignmentDetailsDto(
        int AssignmentId,
        int AssessmentId,
        int SectionId,
        string AssessmentTitle,
        string? Description,
        DateTime CreatedAt,
        DateTime Deadline,
        bool AllowLateSubmission,
        bool AllowResubmission,
        List<AssignmentMaterialDto> Materials
    );
}