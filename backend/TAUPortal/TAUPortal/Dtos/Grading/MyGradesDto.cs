namespace TAUPortal.Dtos.Grading
{
    // Combines a student's own per-assessment scores with their recorded final letter grade
    // (null until an instructor submits one) for a single enrollment. Returned by
    // StudentMeController's GET dashboard/courses/{enrollmentId}/grades.
    public record MyGradesDto(
        int EnrollmentId,
        List<AssessmentResultDetailsDto> AssessmentResults,
        string? FinalLetterGrade
    );
}
