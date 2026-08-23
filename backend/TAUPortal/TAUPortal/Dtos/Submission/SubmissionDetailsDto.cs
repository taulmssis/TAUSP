namespace TAUPortal.Dtos.Submission
{
    public record SubmissionDetailsDto(

        int Id,
        int AssignmentId,
        DateTime SubmittedAt,
        bool IsLate,
        string? FileURL,
        string? FileTitle

        );
}
