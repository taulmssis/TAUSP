namespace TAUPortal.Dtos.Submission
{
    public record SubmissionDetailsDto(
        int Id,
        int AssignmentId,
        DateTime SubmittedAt,
        bool IsLate,
        string? FileURL,
        string? FileTitle,
        int? EnrollmentId = null,
        string? StudentNumber = null,
        string? StudentFirstName = null,
        string? StudentLastName = null
    );
}
