namespace TAUPortal.Dtos.Transcript
{
    public record TranscriptSemesterDto(
        int SemesterId,
        string SemesterName,
        decimal SemesterGPA,
        List<TranscriptCourseDto> Courses
    );
}
