using TAUPortal.Dtos.Authentication;
using TAUPortal.Dtos.Login;

namespace TAUPortal.Interfaces
{
    public interface IAuthService
    {
        Task<ServiceResult<LoginResponseDto>> LoginAsync(
            LoginRequestDto loginRequestDto,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<LoginResponseDto>> RefreshAsync(
            string refreshToken,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<bool>> ChangePasswordAsync(
            int UserId,
            PasswordChangeDto request,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<bool>> LogoutAsync(
            string refreshToken,
            CancellationToken cancellationToken = default);
    }
}
