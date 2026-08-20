namespace TAUPortal.Dtos.Grading
{
    public record AssessmentResultDetailsDto(
        int Id,
        int AssessmentId,
        int EnrollmentId,
        decimal Score
    );
}