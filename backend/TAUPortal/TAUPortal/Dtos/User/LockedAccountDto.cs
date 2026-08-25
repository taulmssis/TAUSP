namespace TAUPortal.Dtos.User
{
    public record LockedAccountDto(
        int ID,
        string Username,
        string UniversityEmail,
        int FailedLoginAttempts,
        DateTime? FirstFailedLoginAt,
        DateTime? LockedUntil
        );
}
