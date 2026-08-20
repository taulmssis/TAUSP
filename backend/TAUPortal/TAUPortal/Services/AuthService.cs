using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using TAUPortal.Configuration;
using TAUPortal.Data;
using TAUPortal.Dtos.Authentication;
using TAUPortal.Dtos.Login;
using TAUPortal.Interfaces;
using TAUPortal.Models.Enums;

namespace TAUPortal.Services
{
    public class AuthService : IAuthService
    {
        private readonly TAUPortalDbContext _context;
        private readonly IPasswordService _passwordService;
        private readonly JwtSettings _jwtSettings;

        public AuthService(TAUPortalDbContext context, IPasswordService passwordService, JwtSettings jwtSettings)
        {
            _context = context;
            _passwordService = passwordService;
            _jwtSettings = jwtSettings;
        }

        public async Task<ServiceResult<LoginResponseDto>> LoginAsync(
            LoginRequestDto loginRequest,
            CancellationToken cancellationToken = default)
        {
            var user = await _context.Users.Include(u => u.Role).FirstOrDefaultAsync(u => u.Username == loginRequest.Username, cancellationToken);

            if (user == null || !user.IsActive)
                return new ServiceResult<LoginResponseDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Validation,
                    ErrorMessage = "Invalid username or password."
                };

            var validPassword = _passwordService.VerifyPassword(loginRequest.Password, user.PasswordHash);

            if (!validPassword)
                return new ServiceResult<LoginResponseDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Validation,
                    ErrorMessage = "Invalid username or password."
                };

            var claims = new List<Claim>{
                new Claim(ClaimTypes.NameIdentifier, user.ID.ToString()),
                new Claim(JwtRegisteredClaimNames.Name, user.Username),
                new Claim(ClaimTypes.Role, user.Role.RoleName.ToString()),
                new Claim("PersonID", user.PersonID.ToString())
            };

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_jwtSettings.Key));

            var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
            var expiresAt = DateTime.UtcNow.AddMinutes(_jwtSettings.ExpirationMinutes);

            var token = new JwtSecurityToken(
                issuer: _jwtSettings.Issuer,
                audience: _jwtSettings.Audience,
                claims: claims,
                expires: expiresAt,
                signingCredentials: credentials);

            var tokenString = new JwtSecurityTokenHandler().WriteToken(token);

            var loginResponse = new LoginResponseDto(tokenString, expiresAt, user.Role.RoleName.ToString());

            return new ServiceResult<LoginResponseDto> { 
                Success = true,
                Data = loginResponse
            };

        }

        public async Task<ServiceResult<bool>> ChangePasswordAsync(
            int UserId,
            PasswordChangeDto request,
            CancellationToken cancellationToken = default)
        {
            var user = await _context.Users.FirstOrDefaultAsync(u => u.ID == UserId, cancellationToken);

            if (user == null)
            {
                return new ServiceResult<bool>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "User not found."
                };
            }

            var verifyOldPassword = _passwordService.VerifyPassword(request.OldPassword, user.PasswordHash);

            if(!verifyOldPassword)
                return new ServiceResult<bool> {
                    Success = false,
                    ErrorType = ErrorType.Validation,
                    ErrorMessage = "The current password is incorrect."
                };

            user.PasswordHash = _passwordService.HashPassword(request.NewPassword);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return new ServiceResult<bool>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "The password could not be updated. Please try again."
                };
            }

            return new ServiceResult<bool>
            {
                Success = true,
                Data = true
            };
        }
    }
}
