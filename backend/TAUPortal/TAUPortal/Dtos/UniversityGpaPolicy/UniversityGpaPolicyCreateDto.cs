namespace TAUPortal.Dtos.UniversityGpaPolicy
{
    public record UniversityGpaPolicyCreateDto(
        int UniversityID,
        decimal MinCGPA,
        decimal MaxCGPA,
        decimal MaxCreditsPerSemester,
        int MaxRetakesPerSemester
    );
}
