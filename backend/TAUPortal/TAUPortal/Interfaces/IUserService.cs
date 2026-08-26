using TAUPortal.Dtos.User;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface IUserService
    {
    Task<ServiceResult<List<UserDetailsDto>>> GetUsersAsync(
        CancellationToken cancellationToken = default);
    Task<ServiceResult<UserDetailsDto>> GetUserByIdAsync(
        int id,
        CancellationToken cancellationToken = default);

    Task<ServiceResult<UserCreatedDto>> CreateUserAsync(
        UserCreateDto request,
        CancellationToken cancellationToken = default);

    Task<ServiceResult<UserDetailsDto>> UpdateUserAsync(
        int id,
        UserUpdateDto request,
        CancellationToken cancellationToken = default);

    Task<ServiceResult<UserDetailsDto>> DeleteUserAsync(
        int id,
        CancellationToken cancellationToken = default);

    Task<ServiceResult<List<LockedAccountDto>>> GetLockedAccountsAsync(
        CancellationToken cancellationToken = default);

    Task<ServiceResult<UserDetailsDto>> UnlockUserAsync(
        int id,
        CancellationToken cancellationToken = default);

    Task<ServiceResult<PasswordResetResultDto>> ResetPasswordAsync(
        int id,
        CancellationToken cancellationToken = default);
    }
}
