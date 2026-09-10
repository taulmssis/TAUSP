using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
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

            SetRefreshTokenCookie(result.Data!.RefreshToken);

            return Ok(new
            {
                accessToken = result.Data.AccessToken,
                expiresAt = result.Data.ExpiresAt,
                roleName = result.Data.RoleName
            });
        }

        [AllowAnonymous]
        [HttpPost("refresh")]
        [EnableRateLimiting("RefreshLimiter")]
        public async Task<IActionResult> Refresh(
            CancellationToken cancellationToken = default)
        {
            var refreshToken = Request.Cookies["refreshToken"];

            if (string.IsNullOrEmpty(refreshToken))
                return Unauthorized();

            var result = await _authService.RefreshAsync(refreshToken, cancellationToken);

            if (!result.Success)
            {
                ClearRefreshTokenCookie();
                return this.ToActionResult(result);
            }

            SetRefreshTokenCookie(result.Data!.RefreshToken);

            return Ok(new
            {
                accessToken = result.Data.AccessToken,
                expiresAt = result.Data.ExpiresAt,
                roleName = result.Data.RoleName
            });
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
            CancellationToken cancellationToken = default)
        {
            var refreshToken = Request.Cookies["refreshToken"];

            ServiceResult<bool>? result = null;

            if (!string.IsNullOrEmpty(refreshToken))
            {
                result = await _authService.LogoutAsync(refreshToken, cancellationToken);
            }

            ClearRefreshTokenCookie();

            if (result is { Success: false })
                return this.ToActionResult(result);

            return NoContent();
        }

        private void SetRefreshTokenCookie(string refreshToken)
        {
            Response.Cookies.Append("refreshToken", refreshToken, new CookieOptions
            {
                HttpOnly = true,
                Secure = Request.IsHttps,
                SameSite = SameSiteMode.Strict,
                Path = "/api/auth",
                Expires = DateTimeOffset.UtcNow.AddDays(1)
            });
        }

        private void ClearRefreshTokenCookie()
        {
            Response.Cookies.Delete("refreshToken", new CookieOptions { Path = "/api/auth" });
        }
    }
}