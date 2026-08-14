using TAUPortal.Models.Tables;

namespace TAUPortal.Interfaces
{
    public interface IPasswordService
    {
        string HashPassword(User user, string password);
        bool VerifyPassword(User user, string password, string hashedPassword);
    }
}
