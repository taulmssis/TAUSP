namespace TAUPortal.Dtos.Transcript
{
    public record TranscriptDto(
        int StudentId,
        decimal? CumulativeGPA,
        List<TranscriptSemesterDto> Semesters
    );
}
