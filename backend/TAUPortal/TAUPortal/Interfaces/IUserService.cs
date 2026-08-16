using TAUPortal.Dtos.User;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface IUserService
    {
        Task<List<UserDetailsDto>> GetUsersAsync();

        Task<UserDetailsDto?> GetUserByIdAsync(int id);

        Task<UserCreatedDto?> CreateUserAsync(UserCreateDto request);

        Task<UserDetailsDto?> UpdateUserAsync(
            int id,
            UserUpdateDto request);

        Task<ServiceResult<UserDetailsDto>> DeleteUserAsync(int id);
    }
}