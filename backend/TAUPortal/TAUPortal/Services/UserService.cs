using Microsoft.EntityFrameworkCore;
using System.Security.Cryptography;
using TAUPortal.Data;
using TAUPortal.Dtos.User;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class UserService : IUserService
    {
        private readonly TAUPortalDbContext _context;
        private readonly IPasswordService _passwordService;
        public UserService(TAUPortalDbContext context, IPasswordService passwordService)
        {
            _context = context;
            _passwordService = passwordService;
        }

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
                password[i] = chars[RandomNumberGenerator.GetInt32(chars.Length)];
        });
    }

    public async Task<List<UserDetailsDto>> GetUsersAsync()
        {
            return await _context.Users
                .Select(u => new UserDetailsDto(
                    u.ID,
                    u.PersonID,
                    u.RoleID,
                    u.Role.RoleName.ToString(),
                    u.Username,
                    u.UniversityEmail,
                    u.IsActive
                ))
                .ToListAsync();
        }

        public async Task<UserDetailsDto?> GetUserByIdAsync(int id)
        {
            return await _context.Users
                .Where(u => u.ID == id)
                .Select(u => new UserDetailsDto(
                    u.ID,
                    u.PersonID,
                    u.RoleID,
                    u.Role.RoleName.ToString(),
                    u.Username,
                    u.UniversityEmail,
                    u.IsActive
                ))
                .FirstOrDefaultAsync();
        }

        public async Task<UserCreatedDto?> CreateUserAsync(UserCreateDto request)
        {
            var existingUser = await _context.Users.AnyAsync(u => u.PersonID == request.PersonID);
            if (existingUser)
                return null;

            var person = await _context.People
                .Include(p => p.Student)
                .Include(p => p.Instructor)
                .FirstOrDefaultAsync(p => p.ID == request.PersonID);

            var role = await _context.Roles
                .FirstOrDefaultAsync(r => r.ID == request.RoleID);

            if (person == null || role == null)
                return null;

            string username;

            if (person.Student != null)
            {
                username = $"u{person.Student.ID}";
            }
            else if (person.Instructor != null)
            {
                username = request.UniversityEmail.Split('@')[0];
            }
            else
            {
                return null;
            }

            var temporaryPassword = GenerateTemporaryPassword();
            var passwordHash = _passwordService.HashPassword(temporaryPassword);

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
            await _context.SaveChangesAsync();

            var userDetails = await GetUserByIdAsync(user.ID);

            return new UserCreatedDto(
                userDetails!,
                temporaryPassword
            );
        }

        public async Task<UserDetailsDto?> UpdateUserAsync(
            int id,
            UserUpdateDto request)
        {
            var user = await _context.Users
                .FirstOrDefaultAsync(u => u.ID == id);

            if (user == null)
                return null;

            if (request.UniversityEmail != null)
                user.UniversityEmail = request.UniversityEmail;

            if (request.RoleID.HasValue)
                user.RoleID = request.RoleID.Value;

            if (request.IsActive.HasValue)
                user.IsActive = request.IsActive.Value;

            await _context.SaveChangesAsync();

            return await GetUserByIdAsync(id);
        }

        public async Task<ServiceResult<UserDetailsDto>> DeleteUserAsync(int id)
        {
            var user = await _context.Users
                .FirstOrDefaultAsync(u => u.ID == id);

            if (user == null)
            {
                return new ServiceResult<UserDetailsDto>
                {
                    Success = false,
                    ErrorMessage = "User not found."
                };
            }

            var details = await GetUserByIdAsync(id);

            _context.Users.Remove(user);
            await _context.SaveChangesAsync();

            return new ServiceResult<UserDetailsDto>
            {
                Success = true,
                Data = details
            };
        }
    }
}