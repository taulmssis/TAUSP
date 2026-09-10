using System.Linq.Expressions;
using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.User;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;
using TAUPortal.Validations;

namespace TAUPortal.Services
{
    public class UserService : IUserService
    {
        private readonly TAUPortalDbContext _context;
        private readonly IPasswordService _passwordService;
        private readonly IRoleValidator _roleValidator;
        private readonly IAuditLogService _auditLogService;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public UserService(
            TAUPortalDbContext context,
            IPasswordService passwordService,
            IRoleValidator roleValidator,
            IAuditLogService auditLogService,
            IHttpContextAccessor httpContextAccessor)
        {
            _context = context;
            _passwordService = passwordService;
            _roleValidator = roleValidator;
            _auditLogService = auditLogService;
            _httpContextAccessor = httpContextAccessor;
        }

        private static readonly Expression<Func<User, UserDetailsDto>> ProjectToDto =
            u => new UserDetailsDto(
                u.ID,
                u.PersonID,
                u.RoleID,
                u.Role.RoleName.ToString(),
                u.Username,
                u.UniversityEmail,
                u.IsActive
            );

        private static readonly Func<User, UserDetailsDto> ToDto =
            ProjectToDto.Compile();

        private string GenerateTemporaryPassword(int length = 12)
        {
            const string chars =
                "ABCDEFGHIJKLMNOPQRSTUVWXYZ" +
                "abcdefghijklmnopqrstuvwxyz" +
                "0123456789" +
                "!@#$%^&*";

            return string.Create(length, chars, (password, chars) =>
            {
                for (int i = 0; i < password.Length; i++)
                    password[i] =
                        chars[RandomNumberGenerator.GetInt32(chars.Length)];
            });
        }

        public async Task<ServiceResult<List<UserDetailsDto>>> GetUsersAsync(
            CancellationToken cancellationToken = default)
        {
            var users = await _context.Users
                .AsNoTracking()
                .Select(ProjectToDto)
                .ToListAsync(cancellationToken);

            return new ServiceResult<List<UserDetailsDto>>
            {
                Success = true,
                Data = users
            };
        }

        public async Task<ServiceResult<UserDetailsDto>> GetUserByIdAsync(
            int id,
            CancellationToken cancellationToken = default)
        {
            var user = await _context.Users
                .AsNoTracking()
                .Where(u => u.ID == id)
                .Select(ProjectToDto)
                .FirstOrDefaultAsync(cancellationToken);

            if (user == null)
            {
                return Fail<UserDetailsDto>(ErrorType.NotFound, "User not found.");
            }

            return new ServiceResult<UserDetailsDto>
            {
                Success = true,
                Data = user
            };
        }

        public async Task<ServiceResult<UserCreatedDto>> CreateUserAsync(
            UserCreateDto request,
            CancellationToken cancellationToken = default)
        {
            var existingUser = await _context.Users
                .AnyAsync(
                    u => u.PersonID == request.PersonID,
                    cancellationToken);

            if (existingUser)
            {
                return Fail<UserCreatedDto>(ErrorType.Conflict, "This person already has a user account.");
            }

            var person = await _context.People
                .Include(p => p.Student)
                .Include(p => p.Instructor)
                .FirstOrDefaultAsync(
                    p => p.ID == request.PersonID,
                    cancellationToken);

            if (person == null)
            {
                return Fail<UserCreatedDto>(ErrorType.NotFound, "Person not found.");
            }

            var role = await _context.Roles
                .FirstOrDefaultAsync(
                    r => r.ID == request.RoleID,
                    cancellationToken);

            if (role == null)
            {
                return Fail<UserCreatedDto>(ErrorType.NotFound, "Role not found.");
            }

            if (!_roleValidator.IsRoleValidForPerson(
                role.RoleName,
                person))
            {
                return Fail<UserCreatedDto>(ErrorType.Conflict, "This role is not valid for this person.");
            }

            string username;

            if (role.RoleName == RoleType.Admin)
            {
                username = $"admin{person.ID}";
            }
            else if (person.Student != null)
            {
                username = $"u{person.Student.StudentNumber}";
            }
            else if (person.Instructor != null)
            {
                username = request.UniversityEmail.Split('@')[0];
            }
            else
            {
                return Fail<UserCreatedDto>(ErrorType.Conflict, "Unable to generate a username for this person.");
            }

            var temporaryPassword = GenerateTemporaryPassword();
            var passwordHash =
                _passwordService.HashPassword(temporaryPassword);

            var user = new User
            {
                PersonID = request.PersonID,
                RoleID = request.RoleID,
                UniversityEmail = request.UniversityEmail,
                Username = username,
                PasswordHash = passwordHash,
                IsActive = true
            };

            _context.Users.Add(user);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail<UserCreatedDto>(ErrorType.Conflict, "Could not create user due to a data conflict.");
            }

            var userDetails = new UserDetailsDto(
                user.ID,
                user.PersonID,
                user.RoleID,
                role.RoleName.ToString(),
                user.Username,
                user.UniversityEmail,
                user.IsActive
            );

            await _auditLogService.LogAsync(
                AuditEventType.UserCreated,
                _httpContextAccessor.GetUserId(),
                $"Created user '{user.Username}' (UserID {user.ID}) for PersonID {user.PersonID} with role {role.RoleName}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<UserCreatedDto>
            {
                Success = true,
                Data = new UserCreatedDto(
                    userDetails,
                    temporaryPassword)
            };
        }

        public async Task<ServiceResult<UserDetailsDto>> UpdateUserAsync(
            int id,
            UserUpdateDto request,
            CancellationToken cancellationToken = default)
        {
            var user = await _context.Users
                .Include(u => u.Role)
                .FirstOrDefaultAsync(
                    u => u.ID == id,
                    cancellationToken);

            if (user == null)
            {
                return Fail<UserDetailsDto>(ErrorType.NotFound, "User not found.");
            }

            var previousRoleName = user.Role.RoleName;
            var previousIsActive = user.IsActive;
            var previousEmail = user.UniversityEmail;

            if (request.UniversityEmail != null)
                user.UniversityEmail = request.UniversityEmail;

            if (request.RoleID.HasValue)
            {
                var newRole = await _context.Roles
                    .FirstOrDefaultAsync(
                        r => r.ID == request.RoleID.Value,
                        cancellationToken);

                if (newRole == null)
                {
                    return Fail<UserDetailsDto>(ErrorType.NotFound, "Role not found.");
                }

                var person = await _context.People
                    .Include(p => p.Student)
                    .Include(p => p.Instructor)
                    .FirstOrDefaultAsync(
                        p => p.ID == user.PersonID,
                        cancellationToken);

                if (person == null)
                {
                    return Fail<UserDetailsDto>(ErrorType.NotFound, "Person not found.");
                }

                if (!_roleValidator.IsRoleValidForPerson(
                    newRole.RoleName,
                    person))
                {
                    return Fail<UserDetailsDto>(ErrorType.Conflict, "This role is not valid for this person.");
                }

                user.RoleID = newRole.ID;
                user.Role = newRole;
            }

            if (request.IsActive.HasValue)
            {
                if (previousIsActive && !request.IsActive.Value)
                {
                    user.TokenVersion++;
                }

                user.IsActive = request.IsActive.Value;
            }

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return Fail<UserDetailsDto>(ErrorType.Conflict, "This user was modified by someone else. Please reload and try again.");
            }
            catch (DbUpdateException)
            {
                return Fail<UserDetailsDto>(ErrorType.Conflict, "Could not update user due to a data conflict.");
            }

            if (user.Role.RoleName != previousRoleName)
            {
                await _auditLogService.LogAsync(
                    AuditEventType.UserRoleChanged,
                    _httpContextAccessor.GetUserId(),
                    $"UserID {user.ID}: role changed from {previousRoleName} to {user.Role.RoleName}.",
                    _httpContextAccessor.GetIpAddress(),
                    cancellationToken);
            }

            if (user.IsActive != previousIsActive)
            {
                await _auditLogService.LogAsync(
                    user.IsActive ? AuditEventType.UserActivated : AuditEventType.UserDeactivated,
                    _httpContextAccessor.GetUserId(),
                    $"UserID {user.ID}: account {(user.IsActive ? "activated" : "deactivated")}.",
                    _httpContextAccessor.GetIpAddress(),
                    cancellationToken);
            }

            if (user.UniversityEmail != previousEmail)
            {
                await _auditLogService.LogAsync(
                    AuditEventType.UserUpdated,
                    _httpContextAccessor.GetUserId(),
                    $"UserID {user.ID}: university email changed.",
                    _httpContextAccessor.GetIpAddress(),
                    cancellationToken);
            }

            return new ServiceResult<UserDetailsDto>
            {
                Success = true,
                Data = ToDto(user)
            };
        }

        public async Task<ServiceResult<UserDetailsDto>> DeleteUserAsync(
            int id,
            CancellationToken cancellationToken = default)
        {
            var user = await _context.Users
                .Include(u => u.Role)
                .FirstOrDefaultAsync(
                    u => u.ID == id,
                    cancellationToken);

            if (user == null)
            {
                return Fail<UserDetailsDto>(ErrorType.NotFound, "User not found.");
            }

            var userDetails = ToDto(user);

            _context.Users.Remove(user);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail<UserDetailsDto>(ErrorType.Conflict, "Cannot delete this user because related records still reference them.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.UserDeleted,
                _httpContextAccessor.GetUserId(),
                $"Deleted user '{userDetails.Username}' (UserID {id}).",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<UserDetailsDto>
            {
                Success = true,
                Data = userDetails
            };
        }

        public async Task<ServiceResult<List<LockedAccountDto>>> GetLockedAccountsAsync(
            CancellationToken cancellationToken = default)
        {
            var now = DateTime.UtcNow;

            var lockedAccounts = await _context.Users
                .AsNoTracking()
                .Where(u => u.LockedUntil != null && u.LockedUntil > now)
                .Select(u => new LockedAccountDto(
                    u.ID,
                    u.Username,
                    u.UniversityEmail,
                    u.FailedLoginAttempts,
                    u.FirstFailedLoginAt,
                    u.LockedUntil
                ))
                .ToListAsync(cancellationToken);

            return new ServiceResult<List<LockedAccountDto>>
            {
                Success = true,
                Data = lockedAccounts
            };
        }

        public async Task<ServiceResult<UserDetailsDto>> UnlockUserAsync(
            int id,
            CancellationToken cancellationToken = default)
        {
            var user = await _context.Users
                .Include(u => u.Role)
                .FirstOrDefaultAsync(u => u.ID == id, cancellationToken);

            if (user == null)
            {
                return Fail<UserDetailsDto>(ErrorType.NotFound, "User not found.");
            }

            user.LockedUntil = null;
            user.FailedLoginAttempts = 0;
            user.FirstFailedLoginAt = null;

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return Fail<UserDetailsDto>(ErrorType.Conflict, "This user was modified by someone else. Please reload and try again.");
            }
            catch (DbUpdateException)
            {
                return Fail<UserDetailsDto>(ErrorType.Conflict, "Could not unlock user due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.AccountUnlocked,
                _httpContextAccessor.GetUserId(),
                $"UserID {user.ID} ('{user.Username}') unlocked by admin.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<UserDetailsDto>
            {
                Success = true,
                Data = ToDto(user)
            };
        }

        public async Task<ServiceResult<PasswordResetResultDto>> ResetPasswordAsync(
            int id,
            CancellationToken cancellationToken = default)
        {
            var user = await _context.Users
                .FirstOrDefaultAsync(u => u.ID == id, cancellationToken);

            if (user == null)
            {
                return Fail<PasswordResetResultDto>(
                    ErrorType.NotFound,
                    "User not found.");
            }

            var temporaryPassword = GenerateTemporaryPassword();

            user.PasswordHash = _passwordService.HashPassword(temporaryPassword);


            // Reset lockout state as well.
            user.LockedUntil = null;
            user.FailedLoginAttempts = 0;
            user.FirstFailedLoginAt = null;

            // Revoke existing sessions.
            var activeRefreshTokens = await _context.RefreshTokens
                .Where(rt =>
                    rt.UserID == user.ID &&
                    rt.RevokedAt == null)
                .ToListAsync(cancellationToken);

            var now = DateTime.UtcNow;

            foreach (var refreshToken in activeRefreshTokens)
            {
                refreshToken.RevokedAt = now;
            }

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return Fail<PasswordResetResultDto>(
                    ErrorType.Conflict,
                    "This user was modified by someone else. Please reload and try again.");
            }
            catch (DbUpdateException)
            {
                return Fail<PasswordResetResultDto>(
                    ErrorType.Conflict,
                    "Could not reset password due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.PasswordResetByAdmin,
                _httpContextAccessor.GetUserId(),
                $"Password reset for UserID {user.ID} ('{user.Username}') by admin.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<PasswordResetResultDto>
            {
                Success = true,
                Data = new PasswordResetResultDto(
                    user.ID,
                    user.Username,
                    temporaryPassword)
            };
        }

        private static ServiceResult<T> Fail<T>(ErrorType errorType, string? message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };

    }
}