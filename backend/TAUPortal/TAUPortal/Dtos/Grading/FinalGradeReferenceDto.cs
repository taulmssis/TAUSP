namespace TAUPortal.Dtos.Grading
{
    // Reference number shown to the instructor before they decide the letter grade
    public record FinalGradeReferenceDto(
        int EnrollmentId,
        decimal WeightedScore,
        int AssessmentsGraded,
        int AssessmentsTotal
    );
}