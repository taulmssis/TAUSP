namespace TAUPortal.Validations
{
    public class PasswordValidator : IPasswordValidator
    {
        private const int MinLength = 8;
        private const int MaxLength = 128;

        public bool IsValid(string password, out string? errorMessage)
        {
            if (string.IsNullOrEmpty(password))
            {
                errorMessage = "Password is required.";
                return false;
            }

            if (password.Length < MinLength)
            {
                errorMessage = $"Password must be at least {MinLength} characters long.";
                return false;
            }

            if (password.Length > MaxLength)
            {
                errorMessage = $"Password must be no more than {MaxLength} characters long.";
                return false;
            }

            if (password.Any(char.IsWhiteSpace))
            {
                errorMessage = "Password must not contain whitespace.";
                return false;
            }

            if (!password.Any(char.IsUpper))
            {
                errorMessage = "Password must contain at least one uppercase letter.";
                return false;
            }

            if (!password.Any(char.IsLower))
            {
                errorMessage = "Password must contain at least one lowercase letter.";
                return false;
            }

            if (!password.Any(char.IsDigit))
            {
                errorMessage = "Password must contain at least one digit.";
                return false;
            }

            if (!password.Any(c => char.IsSymbol(c) || char.IsPunctuation(c)))
            {
                errorMessage = "Password must contain at least one special character.";
                return false;
            }

            errorMessage = null;
            return true;
        }
    }
}
