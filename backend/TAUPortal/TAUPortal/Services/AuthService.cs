using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using TAUPortal.Configuration;
using TAUPortal.Data;
using TAUPortal.Dtos.Authentication;
using TAUPortal.Dtos.Login;
using TAUPortal.Interfaces;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;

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

        private string GenerateRefreshToken()
        {
            var randomBytes = RandomNumberGenerator.GetBytes(64);
            return Convert.ToBase64String(randomBytes);
        }
        private string HashRefreshToken(string refreshToken)
        {
            using var sha256 = SHA256.Create();

            var bytes = Encoding.UTF8.GetBytes(refreshToken);
            var hash = sha256.ComputeHash(bytes);

            return Convert.ToBase64String(hash);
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

            var refreshToken = GenerateRefreshToken();

            var refreshTokenHash = HashRefreshToken(refreshToken);

            var refreshTokenEntity = new RefreshToken
            {
                UserID = user.ID,
                TokenHash = refreshTokenHash,
                CreatedAt = DateTime.UtcNow,
                ExpiresAt = DateTime.UtcNow.AddDays(1),
                LastUsedAt = DateTime.UtcNow
            };

            _context.RefreshTokens.Add(refreshTokenEntity);

            await _context.SaveChangesAsync(cancellationToken);

            var loginResponse = new LoginResponseDto(tokenString, expiresAt, user.Role.RoleName.ToString(), refreshToken);

            return new ServiceResult<LoginResponseDto> { 
                Success = true,
                Data = loginResponse
            };

        }

        private async Task RevokeAllRefreshTokensAsync(
            int userId,
            CancellationToken cancellationToken = default)
        {
            var activeTokens = await _context.RefreshTokens
                .Where(rt => rt.UserID == userId && rt.RevokedAt == null)
                .ToListAsync(cancellationToken);

            foreach (var token in activeTokens)
                token.RevokedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync(cancellationToken);
        }

        private async Task MarkAllRefreshTokensRevokedAsync(
            int userId,
            CancellationToken cancellationToken = default)
        {
            var activeTokens = await _context.RefreshTokens
                .Where(rt => rt.UserID == userId && rt.RevokedAt == null)
                .ToListAsync(cancellationToken);

            foreach (var token in activeTokens)
                token.RevokedAt = DateTime.UtcNow;
        }

        public async Task<ServiceResult<LoginResponseDto>> RefreshAsync(
            string refreshToken,
            CancellationToken cancellationToken = default)
        {
            var tokenHash = HashRefreshToken(refreshToken);

            var storedToken = await _context.RefreshTokens
                .Include(rt => rt.User)
                .ThenInclude(u => u.Role)
                .FirstOrDefaultAsync(
                    rt => rt.TokenHash == tokenHash,
                    cancellationToken);
            
            if (storedToken == null)
                return new ServiceResult<LoginResponseDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Unauthorized,
                    ErrorMessage = "Invalid refresh token."
                };

            if (storedToken.RevokedAt != null)
            {
                await RevokeAllRefreshTokensAsync(storedToken.UserID, cancellationToken);
                return new ServiceResult<LoginResponseDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Unauthorized,
                    ErrorMessage = "Refresh token has been revoked."
                };
            }


            if (storedToken.ExpiresAt <= DateTime.UtcNow)
            {
                return new ServiceResult<LoginResponseDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Unauthorized,
                    ErrorMessage = "Refresh token has expired."
                };
            }

            if (!storedToken.User.IsActive)
            {
                return new ServiceResult<LoginResponseDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Unauthorized,
                    ErrorMessage = "User account is inactive."
                };
            }

            var user = storedToken.User;

            var claims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, user.ID.ToString()),
                new Claim(JwtRegisteredClaimNames.Name, user.Username),
                new Claim(ClaimTypes.Role, user.Role.RoleName.ToString()),
                new Claim("PersonID", user.PersonID.ToString())
            };

            var key = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(_jwtSettings.Key));

            var credentials = new SigningCredentials(
                key,
                SecurityAlgorithms.HmacSha256);

            var expiresAt = DateTime.UtcNow.AddMinutes(
                _jwtSettings.ExpirationMinutes);

            var accessToken = new JwtSecurityToken(
                issuer: _jwtSettings.Issuer,
                audience: _jwtSettings.Audience,
                claims: claims,
                expires: expiresAt,
                signingCredentials: credentials);

            var accessTokenString =
                new JwtSecurityTokenHandler().WriteToken(accessToken);

            //Rotate refresh token

            var newRefreshToken = GenerateRefreshToken();
            var newRefreshTokenHash = HashRefreshToken(newRefreshToken);

            var newStoredToken = new RefreshToken
            {
                UserID = user.ID,
                TokenHash = newRefreshTokenHash,
                CreatedAt = DateTime.UtcNow,
                ExpiresAt = DateTime.UtcNow.AddDays(1),
                LastUsedAt = DateTime.UtcNow
            };

            storedToken.RevokedAt = DateTime.UtcNow;
            storedToken.LastUsedAt = DateTime.UtcNow;
            storedToken.ReplacedByToken = newStoredToken;

            _context.RefreshTokens.Add(newStoredToken);

            await _context.SaveChangesAsync(cancellationToken);

            return new ServiceResult<LoginResponseDto>
            {
                Success = true,
                Data = new LoginResponseDto(
                    accessTokenString,
                    expiresAt,
                    user.Role.RoleName.ToString(),
                    newRefreshToken)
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
                await MarkAllRefreshTokensRevokedAsync(UserId, cancellationToken);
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
        public async Task<ServiceResult<bool>> LogoutAsync(
            string refreshToken,
            CancellationToken cancellationToken = default)
        {
            var tokenHash = HashRefreshToken(refreshToken);

            var storedToken = await _context.RefreshTokens
                .FirstOrDefaultAsync(rt => rt.TokenHash == tokenHash, cancellationToken);

            if (storedToken != null && storedToken.RevokedAt == null)
            {
                storedToken.RevokedAt = DateTime.UtcNow;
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
                        ErrorMessage = "Could not log out. Please try again."
                    };
                }
            }

            return new ServiceResult<bool> { Success = true, Data = true };
        }
    }
}
