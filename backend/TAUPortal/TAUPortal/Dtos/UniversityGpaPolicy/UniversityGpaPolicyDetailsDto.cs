namespace TAUPortal.Dtos.UniversityGpaPolicy
{
    public record UniversityGpaPolicyDetailsDto(
        int ID,
        int UniversityID,
        decimal MinCGPA,
        decimal MaxCGPA,
        decimal MaxCreditsPerSemester,
        int MaxRetakesPerSemester
    );
}
