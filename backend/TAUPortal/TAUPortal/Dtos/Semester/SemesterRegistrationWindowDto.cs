namespace TAUPortal.Dtos.Semester
{
    public record SemesterRegistrationWindowDto(
        DateTime? RegistrationOpenDate,
        DateTime? RegistrationCloseDate
    );
}
