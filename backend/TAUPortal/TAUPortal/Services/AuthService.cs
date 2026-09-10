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
using TAUPortal.Validations;
using Microsoft.AspNetCore.Http;

namespace TAUPortal.Services
{
    public class AuthService : IAuthService
    {
        private readonly TAUPortalDbContext _context;
        private readonly IPasswordService _passwordService;
        private readonly IPasswordValidator _passwordValidator;
        private readonly JwtSettings _jwtSettings;
        private readonly IAuditLogService _auditLogService;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public AuthService(
            TAUPortalDbContext context,
            IPasswordService passwordService,
            IPasswordValidator passwordValidator,
            JwtSettings jwtSettings,
            IAuditLogService auditLogService,
            IHttpContextAccessor httpContextAccessor)
        {
            _context = context;
            _passwordService = passwordService;
            _passwordValidator = passwordValidator;
            _jwtSettings = jwtSettings;
            _auditLogService = auditLogService;
            _httpContextAccessor = httpContextAccessor;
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
            {
                await _auditLogService.LogAsync(
                    AuditEventType.LoginFailed,
                    user?.ID,
                    "Invalid username or inactive account.",
                    _httpContextAccessor.GetIpAddress(),
                    cancellationToken);

                return Fail<LoginResponseDto>(ErrorType.Validation, "Invalid username or password.");
            }

            // Auto-expiry is self-healing: a lock that has passed its LockedUntil is cleared
            // here rather than by a background job, so there is no scheduled task to run.
            if (user.LockedUntil.HasValue && user.LockedUntil.Value <= DateTime.UtcNow)
            {
                user.LockedUntil = null;
                user.FailedLoginAttempts = 0;
                user.FirstFailedLoginAt = null;
            }

            if (user.LockedUntil.HasValue)
            {
                await _auditLogService.LogAsync(
                    AuditEventType.LoginBlockedAccountLocked,
                    user.ID,
                    "Login attempted against a locked account.",
                    _httpContextAccessor.GetIpAddress(),
                    cancellationToken);

                return Fail<LoginResponseDto>(
                    ErrorType.Forbidden,
                    "This account is locked due to repeated failed login attempts. Contact an administrator to unlock it.");
            }

            var validPassword = _passwordService.VerifyPassword(loginRequest.Password, user.PasswordHash);

            if (!validPassword)
            {
                // The 24h window this counts failures over is distinct from the 24h a lock
                // lasts once triggered: a stale window restarts the count instead of piling
                // onto attempts from days ago.
                if (!user.FirstFailedLoginAt.HasValue ||
                    DateTime.UtcNow - user.FirstFailedLoginAt.Value > TimeSpan.FromHours(24))
                {
                    user.FirstFailedLoginAt = DateTime.UtcNow;
                    user.FailedLoginAttempts = 1;
                }
                else
                {
                    user.FailedLoginAttempts++;
                }

                const int maxFailedLoginAttempts = 50;
                var justLocked = user.FailedLoginAttempts >= maxFailedLoginAttempts;

                if (justLocked)
                {
                    user.LockedUntil = DateTime.UtcNow.AddHours(24);
                    user.TokenVersion++;

                    await _context.RefreshTokens
                        .Where(rt => rt.UserID == user.ID && rt.RevokedAt == null)
                        .ExecuteUpdateAsync(
                            setters => setters.SetProperty(rt => rt.RevokedAt, DateTime.UtcNow),
                            cancellationToken);
                }

                await _context.SaveChangesAsync(cancellationToken);

                await _auditLogService.LogAsync(
                    AuditEventType.LoginFailed,
                    user.ID,
                    "Invalid password.",
                    _httpContextAccessor.GetIpAddress(),
                    cancellationToken);

                if (justLocked)
                {
                    await _auditLogService.LogAsync(
                        AuditEventType.AccountLocked,
                        user.ID,
                        $"Account locked after {user.FailedLoginAttempts} failed login attempts within 24 hours.",
                        _httpContextAccessor.GetIpAddress(),
                        cancellationToken);
                }

                return Fail<LoginResponseDto>(ErrorType.Validation, "Invalid username or password.");
            }

            // Not saved here — user is still tracked and rides along with the
            // RefreshToken insert's SaveChangesAsync below, so this doesn't cost an
            // extra round trip.
            user.FailedLoginAttempts = 0;
            user.FirstFailedLoginAt = null;

            var claims = new List<Claim>{
                new Claim(ClaimTypes.NameIdentifier, user.ID.ToString()),
                new Claim(JwtRegisteredClaimNames.Name, user.Username),
                new Claim(ClaimTypes.Role, user.Role.RoleName.ToString()),
                new Claim("PersonID", user.PersonID.ToString()),
                new Claim("TokenVersion", user.TokenVersion.ToString())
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

            await _auditLogService.LogAsync(
                AuditEventType.LoginSucceeded,
                user.ID,
                "User logged in successfully.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            await _auditLogService.LogAsync(
                AuditEventType.RefreshTokenIssued,
                user.ID,
                "Refresh token issued during login.",
                cancellationToken: cancellationToken);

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

        // Revokes just the rotation lineage the reused token belongs to: walks
        // forward along ReplacedByTokenID from the presented token to whatever
        // token is currently active at the end of that chain, and revokes it.
        // Narrower than RevokeAllRefreshTokensAsync — it doesn't touch sessions
        // from unrelated logins that never touched this chain.
        private async Task RevokeRefreshTokenFamilyAsync(
            int startTokenId,
            CancellationToken cancellationToken = default)
        {
            var now = DateTime.UtcNow;
            var visited = new HashSet<int>();
            int? currentId = startTokenId;

            while (currentId.HasValue && visited.Add(currentId.Value))
            {
                var token = await _context.RefreshTokens
                    .FirstOrDefaultAsync(rt => rt.ID == currentId.Value, cancellationToken);

                if (token == null)
                    break;

                if (token.RevokedAt == null)
                    token.RevokedAt = now;

                currentId = token.ReplacedByTokenID;
            }

            await _context.SaveChangesAsync(cancellationToken);
        }

        public async Task<ServiceResult<LoginResponseDto>> RefreshAsync(
            string refreshToken,
            CancellationToken cancellationToken = default)
        {
            var tokenHash = HashRefreshToken(refreshToken);

            var now = DateTime.UtcNow;

             var storedToken = await _context.RefreshTokens
                .AsNoTracking()
                .Include(rt => rt.User)
                .ThenInclude(u => u.Role)
                .FirstOrDefaultAsync(
                    rt => rt.TokenHash == tokenHash,
                    cancellationToken);

            if (storedToken == null)
            {
                await _auditLogService.LogAsync(
                    AuditEventType.RefreshFailed,
                    null,
                    "Invalid refresh token.",
                    _httpContextAccessor.GetIpAddress(),
                    cancellationToken);
                return Fail<LoginResponseDto>(ErrorType.Unauthorized, "Invalid refresh token.");
            }
            if (storedToken.RevokedAt != null)
            {
                await _auditLogService.LogAsync(
                    AuditEventType.RefreshTokenReuseDetected,
                    storedToken.UserID,
                    "A previously rotated refresh token was reused.",
                    _httpContextAccessor.GetIpAddress(),
                    cancellationToken);

                // Only escalate to revoking the lineage when we know this
                // token was already rotated forward — that's the reliable
                // signal for actual theft/replay. A token revoked for an
                // unrelated reason (logout, password change) still gets
                // logged above, but isn't treated as an attack.
                if (storedToken.ReplacedByTokenID != null)
                {
                    await RevokeRefreshTokenFamilyAsync(storedToken.ID, cancellationToken);
                }

                return Fail<LoginResponseDto>(ErrorType.Unauthorized, "Refresh token has been revoked.");
            }


            if (storedToken.ExpiresAt <= DateTime.UtcNow)
            {
                await _auditLogService.LogAsync(
                    AuditEventType.RefreshFailed,
                    storedToken.UserID,
                    "Refresh token has expired.",
                    _httpContextAccessor.GetIpAddress(),
                    cancellationToken);

                return Fail<LoginResponseDto>(ErrorType.Unauthorized, "Refresh token has expired.");
            }

            if (!storedToken.User.IsActive)
            {
                await _auditLogService.LogAsync(
                    AuditEventType.RefreshFailed,
                    storedToken.UserID,
                    "Refresh attempted for an inactive account.",
                    _httpContextAccessor.GetIpAddress(),
                    cancellationToken);

                return Fail<LoginResponseDto>(ErrorType.Unauthorized, "User account is inactive.");
            }

            await using var transaction =
                    await _context.Database.BeginTransactionAsync(cancellationToken);

            // This try/catch governs ONLY the refresh-token transaction itself.
            // Audit logging is deliberately kept out of it: a log call is an
            // unrelated DB write, and if one were to throw from in here, the
            // catch below would attempt an invalid RollbackAsync on a
            // transaction that had already been committed (success path) or
            // already rolled back (race-loser path). Outcome data is captured
            // in these locals and everything log/response related happens
            // after the try/catch instead.
            bool raceLost;
            User? user = null;
            string? accessTokenString = null;
            DateTime expiresAt = default;
            string? newRefreshToken = null;

            try
            {
                var affectedRows = await _context.RefreshTokens
                    .Where(rt =>
                        rt.ID == storedToken.ID &&
                        rt.RevokedAt == null &&
                        rt.ExpiresAt > now)
                    .ExecuteUpdateAsync(
                        setters => setters
                            .SetProperty(rt => rt.RevokedAt, now)
                            .SetProperty(rt => rt.LastUsedAt, now),
                        cancellationToken);

                raceLost = affectedRows != 1;

                if (raceLost)
                {
                    await transaction.RollbackAsync(cancellationToken);
                }
                else
                {
                    user = storedToken.User;
                    var claims = new List<Claim>
                        {
                        new Claim(
                            ClaimTypes.NameIdentifier,
                            user.ID.ToString()),
                        new Claim(
                            JwtRegisteredClaimNames.Name,
                            user.Username),
                        new Claim(
                            ClaimTypes.Role,
                            user.Role.RoleName.ToString()),
                        new Claim(
                            "PersonID",
                            user.PersonID.ToString()),
                        new Claim(
                            "TokenVersion",
                            user.TokenVersion.ToString())
                        };

                    var key = new SymmetricSecurityKey(
                        Encoding.UTF8.GetBytes(_jwtSettings.Key));

                    var credentials = new SigningCredentials(
                        key,
                        SecurityAlgorithms.HmacSha256);

                    expiresAt = DateTime.UtcNow.AddMinutes(
                        _jwtSettings.ExpirationMinutes);

                    var accessToken = new JwtSecurityToken(
                        issuer: _jwtSettings.Issuer,
                        audience: _jwtSettings.Audience,
                        claims: claims,
                        expires: expiresAt,
                        signingCredentials: credentials);

                    accessTokenString =
                        new JwtSecurityTokenHandler()
                            .WriteToken(accessToken);

                    // -------------------------------
                    // Generate replacement refresh token
                    // -------------------------------

                    newRefreshToken = GenerateRefreshToken();
                    var newRefreshTokenHash =
                        HashRefreshToken(newRefreshToken);

                    var newStoredToken = new RefreshToken
                    {
                        UserID = user.ID,
                        TokenHash = newRefreshTokenHash,
                        CreatedAt = now,
                        ExpiresAt = now.AddDays(1),
                        LastUsedAt = now
                    };

                    _context.RefreshTokens.Add(newStoredToken);

                    // Gives newStoredToken.ID its database-generated value.
                    await _context.SaveChangesAsync(cancellationToken);

                    // Link old token -> new token.
                    var linkedRows = await _context.RefreshTokens
                        .Where(rt => rt.ID == storedToken.ID)
                        .ExecuteUpdateAsync(
                            setters => setters
                                .SetProperty(
                                    rt => rt.ReplacedByTokenID,
                                    newStoredToken.ID),
                            cancellationToken);

                    if (linkedRows != 1)
                    {
                        throw new InvalidOperationException(
                            "Failed to link replacement refresh token.");
                    }

                    await transaction.CommitAsync(cancellationToken);
                }
            }
            catch
            {
                await transaction.RollbackAsync(cancellationToken);
                throw;
            }

            // ---- Everything below runs outside the transaction's try/catch ----

            if (raceLost)
            {
                // The CAS lost the race. Find out what actually happened to
                // the row so a genuine rotation-reuse (this token already
                // rotated forward — by us or by a concurrent request that
                // beat us to it) is told apart from an unrelated revoke
                // (logout/password change landing at the same moment) or the
                // token simply expiring between our initial read and this
                // update. Deliberately audit-only here, no family revoke:
                // whichever request wins this race is a coin flip, so
                // treating the loser as proof of an attack and killing the
                // winner's brand-new token would also punish an ordinary
                // duplicate/double-submit.
                var currentState = await _context.RefreshTokens
                    .AsNoTracking()
                    .FirstOrDefaultAsync(rt => rt.ID == storedToken.ID, cancellationToken);

                if (currentState?.RevokedAt != null)
                {
                    await _auditLogService.LogAsync(
                        AuditEventType.RefreshTokenReuseDetected,
                        storedToken.UserID,
                        "A refresh token was reused concurrently with another request.",
                        _httpContextAccessor.GetIpAddress(),
                        cancellationToken);
                }

                return Fail<LoginResponseDto>(
                    ErrorType.Unauthorized,
                    "Refresh token has already been used or revoked.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.RefreshTokenRevoked,
                user!.ID,
                "Previous refresh token revoked during rotation.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            await _auditLogService.LogAsync(
                AuditEventType.RefreshTokenIssued,
                user.ID,
                "New refresh token issued during rotation.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<LoginResponseDto>
            {
                Success = true,
                Data = new LoginResponseDto(
                    accessTokenString!,
                    expiresAt,
                    user.Role.RoleName.ToString(),
                    newRefreshToken!)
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
                await _auditLogService.LogAsync(
                    AuditEventType.PasswordChangeFailed,
                    UserId,
                    "Password change attempted for a nonexistent user.",
                    _httpContextAccessor.GetIpAddress(),
                    cancellationToken);

                return Fail<bool>(ErrorType.NotFound, "User not found.");
            }

            var verifyOldPassword = _passwordService.VerifyPassword(request.OldPassword, user.PasswordHash);

            if(!verifyOldPassword)
            {
                await _auditLogService.LogAsync(
                    AuditEventType.PasswordChangeFailed,
                    UserId,
                    "Incorrect current password.",
                    _httpContextAccessor.GetIpAddress(),
                    cancellationToken);

                return Fail<bool>(ErrorType.Validation, "The current password is incorrect.");
            }

            if (request.NewPassword == request.OldPassword)
                return Fail<bool>(ErrorType.Validation, "New password must be different from the current password.");

            if (!_passwordValidator.IsValid(request.NewPassword, out var passwordError))
                return Fail<bool>(ErrorType.Validation, passwordError);

            user.PasswordHash = _passwordService.HashPassword(request.NewPassword);

            user.TokenVersion++;

            try
            {
                await MarkAllRefreshTokensRevokedAsync(UserId, cancellationToken);
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail<bool>(ErrorType.Conflict, "The password could not be updated. Please try again.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.PasswordChanged,
                UserId,
                "Password changed successfully. Active refresh tokens revoked.",
                cancellationToken: cancellationToken);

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

            if (storedToken == null)
            {
                await _auditLogService.LogAsync(
                    AuditEventType.LogoutFailed,
                    null,
                    "Logout attempted with an invalid refresh token.",
                    _httpContextAccessor.GetIpAddress(),
                    cancellationToken);

                return new ServiceResult<bool>
                {
                    Success = true,
                    Data = true
                };
            }

            if (storedToken.RevokedAt == null)
            {
                storedToken.RevokedAt = DateTime.UtcNow;
                try
                {
                    await _context.SaveChangesAsync(cancellationToken);
                }
                catch (DbUpdateException)
                {
                    return Fail<bool>(ErrorType.Conflict, "Could not log out. Please try again.");
                }
            }

            await _auditLogService.LogAsync(
                AuditEventType.Logout,
                storedToken.UserID,
                "User logged out successfully.",
                cancellationToken: cancellationToken);

            return new ServiceResult<bool> { Success = true, Data = true };
        }

        private static ServiceResult<T> Fail<T>(ErrorType errorType, string? message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };

    }
}
