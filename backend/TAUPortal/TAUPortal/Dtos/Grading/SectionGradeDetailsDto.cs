namespace TAUPortal.Dtos.Grading
{
    public record SectionGradeDetailsDto(
        int EnrollmentId,
        string LetterGrade,
        DateTime RecordedAt,
        DateTime UpdatedAt
    );
}