namespace TAUPortal.Dtos.University
{
    public record UniversityUpdateDto(
            string? Name,
            decimal? MaxCreditsPerSemester,
            int? MaxRetakesPerSemester,
            int? MaxRetakes)
    ;
}
