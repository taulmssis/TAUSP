using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using TAUPortal.Configuration;
using TAUPortal.Data;
using TAUPortal.Dtos.Login;
using TAUPortal.Interfaces;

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

        public async Task<LoginResponseDto?> LoginAsync(LoginRequestDto loginRequest)
        {
            var user = await _context.Users.Include(u => u.Role).FirstOrDefaultAsync(u => u.Username == loginRequest.Username);

            if (user == null || !user.IsActive)
                return null;

            var validPassword = _passwordService.VerifyPassword(loginRequest.Password, user.PasswordHash);

            if (!validPassword)
                return null;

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

            return new LoginResponseDto(tokenString, expiresAt, user.Role.RoleName.ToString());

        }
    }
}
