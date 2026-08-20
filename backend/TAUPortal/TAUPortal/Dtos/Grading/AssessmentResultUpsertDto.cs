namespace TAUPortal.Dtos.Grading
{
    public record AssessmentResultUpsertDto(
        int EnrollmentId,
        decimal Score
    );
}