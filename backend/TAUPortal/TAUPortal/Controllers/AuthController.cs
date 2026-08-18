using TAUPortal.Dtos.Login;
using TAUPortal.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace TAUPortal.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;

        public AuthController(IAuthService authService) { _authService = authService; }

        [HttpPost("login")]
        public async Task<ActionResult<LoginResponseDto>> Login(LoginRequestDto request)
        {
            var result = await _authService.LoginAsync(request);

            if (result == null)
                return Unauthorized(new
                {
                    message = "Invalid username or password."
                });

            return Ok(result);
        }
    }
}
