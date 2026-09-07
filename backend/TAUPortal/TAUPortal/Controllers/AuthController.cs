using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using System.Security.Claims;
using TAUPortal.Dtos.Authentication;
using TAUPortal.Dtos.Login;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;

namespace TAUPortal.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;

        public AuthController(IAuthService authService) { _authService = authService; }

        // Rate limited by the chained global limiter in Program.cs
        // (7 per 30 min per IP + username, 10 per minute per IP).
        [AllowAnonymous]
        [HttpPost("login")]
        public async Task<IActionResult> Login(
            LoginRequestDto request,
            CancellationToken cancellationToken = default)
        {
            var result = await _authService.LoginAsync(request, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        [AllowAnonymous]
        [HttpPost("refresh")]
        [EnableRateLimiting("RefreshLimiter")]
        public async Task<IActionResult> Refresh(
            RefreshTokenRequestDto request,
            CancellationToken cancellationToken = default)
        {
            var result = await _authService.RefreshAsync(request.RefreshToken, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        [Authorize]
        [HttpPut("change-password")]
        [EnableRateLimiting("ChangePasswordLimiter")]
        public async Task<IActionResult> ChangePassword(
            PasswordChangeDto request,
            CancellationToken cancellationToken = default)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

            if (userIdClaim == null ||
                !int.TryParse(userIdClaim, out var userId))
            {
                return Unauthorized();
            }

            var result = await _authService
                .ChangePasswordAsync(userId, request, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        [Authorize]
        [HttpPost("logout")]
        public async Task<IActionResult> Logout(
            RefreshTokenRequestDto request,
            CancellationToken cancellationToken = default)
        {
            var result = await _authService.LogoutAsync(request.RefreshToken, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);
            return NoContent();
        }


    }
}
