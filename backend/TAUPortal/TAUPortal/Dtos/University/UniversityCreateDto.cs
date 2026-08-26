namespace TAUPortal.Dtos.University
{
    public record UniversityCreateDto(
        string Name,
        decimal MaxCreditsPerSemester,
        int MaxRetakesPerSemester,
        int MaxRetakes
    );
}
