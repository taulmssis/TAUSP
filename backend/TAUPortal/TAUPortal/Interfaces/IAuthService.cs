using TAUPortal.Dtos.Login;

namespace TAUPortal.Interfaces
{
    public interface IAuthService
    {
        Task<LoginResponseDto?> LoginAsync(LoginRequestDto loginRequestDto);
    }
}
