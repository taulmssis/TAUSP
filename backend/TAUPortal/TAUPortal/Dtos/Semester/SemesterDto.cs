namespace TAUPortal.Dtos.Semester
{
    public record SemesterDto(
        int ID,
        string Name,
        DateOnly StartDate,
        DateOnly EndDate,
        bool IsActive,
        DateTime? RegistrationOpenDate,
        DateTime? RegistrationCloseDate
    );
}
