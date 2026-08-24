namespace TAUPortal.Validations
{
    public interface IPasswordValidator
    {
        bool IsValid(string password, out string? errorMessage);
    }
}
