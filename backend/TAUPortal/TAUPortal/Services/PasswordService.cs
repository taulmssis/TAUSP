using Microsoft.AspNetCore.Identity;
using TAUPortal.Interfaces;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class PasswordService : IPasswordService 
    {
        private readonly PasswordHasher<User> _passwordService = new();
        
        public string HashPassword(User user, string password)
        {
            return _passwordService.HashPassword(user, password);
        }

        public bool VerifyPassword(User user, string password, string hashedPassword)
        {
            var result = _passwordService.VerifyHashedPassword(user, hashedPassword, password);

            return result == PasswordVerificationResult.Success || result == PasswordVerificationResult.SuccessRehashNeeded;
        }


    }
}
