namespace TAUPortal.Dtos.Transcript
{
    public record TranscriptCourseDto(
        string CourseCode,
        string CourseName,
        decimal TAUCredits,
        decimal ECTSCredits,
        string LetterGrade,
        decimal? GradePoint
    );
}
