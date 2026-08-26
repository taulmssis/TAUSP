namespace TAUPortal.Dtos.User
{
    public record PasswordResetResultDto(
        int UserId,
        string Username,
        string TemporaryPassword
        );
}
