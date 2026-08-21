namespace TAUPortal.Dtos.Login
{
    public record LoginResponseDto(
        string AccessToken,
        DateTime ExpiresAt,
        string RoleName,
        string RefreshToken
        );
}
