namespace TAUPortal.Dtos.Authentication
{
    public record PasswordChangeDto(
        string OldPassword,
        string NewPassword
        );
}
