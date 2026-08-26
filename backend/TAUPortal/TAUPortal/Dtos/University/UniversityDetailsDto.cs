namespace TAUPortal.Dtos.University
{
    public record UniversityDetailsDto(
        int ID,
        string Name,
        decimal MaxCreditsPerSemester,
        int MaxRetakesPerSemester,
        int MaxRetakes
    );

}
