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

        public UserService(
            TAUPortalDbContext context,
            IPasswordService passwordService,
            IRoleValidator roleValidator)
        {
            _context = context;
            _passwordService = passwordService;
            _roleValidator = roleValidator;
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
                return new ServiceResult<UserDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "User not found."
                };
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
                return new ServiceResult<UserCreatedDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "This person already has a user account."
                };
            }

            var person = await _context.People
                .Include(p => p.Student)
                .Include(p => p.Instructor)
                .FirstOrDefaultAsync(
                    p => p.ID == request.PersonID,
                    cancellationToken);

            if (person == null)
            {
                return new ServiceResult<UserCreatedDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Person not found."
                };
            }

            var role = await _context.Roles
                .FirstOrDefaultAsync(
                    r => r.ID == request.RoleID,
                    cancellationToken);

            if (role == null)
            {
                return new ServiceResult<UserCreatedDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Role not found."
                };
            }

            if (!_roleValidator.IsRoleValidForPerson(
                role.RoleName,
                person))
            {
                return new ServiceResult<UserCreatedDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "This role is not valid for this person."
                };
            }

            string username;

            if (role.RoleName == RoleType.Admin)
            {
                username = $"admin{person.ID}";
            }
            else if (person.Student != null)
            {
                username = $"u{person.Student.ID}";
            }
            else if (person.Instructor != null)
            {
                username = request.UniversityEmail.Split('@')[0];
            }
            else
            {
                return new ServiceResult<UserCreatedDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "Unable to generate a username for this person."
                };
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
                return new ServiceResult<UserCreatedDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "Could not create user due to a data conflict."
                };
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
                return new ServiceResult<UserDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "User not found."
                };
            }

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
                    return new ServiceResult<UserDetailsDto>
                    {
                        Success = false,
                        ErrorType = ErrorType.NotFound,
                        ErrorMessage = "Role not found."
                    };
                }

                var person = await _context.People
                    .Include(p => p.Student)
                    .Include(p => p.Instructor)
                    .FirstOrDefaultAsync(
                        p => p.ID == user.PersonID,
                        cancellationToken);

                if (person == null)
                {
                    return new ServiceResult<UserDetailsDto>
                    {
                        Success = false,
                        ErrorType = ErrorType.NotFound,
                        ErrorMessage = "Person not found."
                    };
                }

                if (!_roleValidator.IsRoleValidForPerson(
                    newRole.RoleName,
                    person))
                {
                    return new ServiceResult<UserDetailsDto>
                    {
                        Success = false,
                        ErrorType = ErrorType.Conflict,
                        ErrorMessage = "This role is not valid for this person."
                    };
                }

                user.RoleID = newRole.ID;
                user.Role = newRole;
            }

            if (request.IsActive.HasValue)
                user.IsActive = request.IsActive.Value;

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return new ServiceResult<UserDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage =
                        "This user was modified by someone else. Please reload and try again."
                };
            }
            catch (DbUpdateException)
            {
                return new ServiceResult<UserDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage =
                        "Could not update user due to a data conflict."
                };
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
                return new ServiceResult<UserDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "User not found."
                };
            }

            var userDetails = ToDto(user);

            _context.Users.Remove(user);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return new ServiceResult<UserDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage =
                        "Cannot delete this user because related records still reference them."
                };
            }

            return new ServiceResult<UserDetailsDto>
            {
                Success = true,
                Data = userDetails
            };
        }
    }
}