namespace TAUPortal.Dtos.UniversityGpaPolicy
{
    public record UniversityGpaPolicyUpdateDto(
        decimal? MinCGPA,
        decimal? MaxCGPA,
        decimal? MaxCreditsPerSemester,
        int? MaxRetakesPerSemester
    );
}
