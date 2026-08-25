using System.Linq;

namespace TAUPortal.Helpers
{
    public static class StudentNumberHelper
    {
        public static string GenerateStudentNumber(int enrollmentYear, int departmentId, int sequence)
        {
            string baseDigits = $"{enrollmentYear % 100:D2}{departmentId:D2}{sequence:D4}";
            int check = ComputeCheckDigit(baseDigits);
            return $"{baseDigits}{check}";
        }

        public static int ComputeCheckDigit(string digits8)
        {
            int sum = 0;
            bool doubleDigit = true;
            for (int i = digits8.Length - 1; i >= 0; i--)
            {
                int d = digits8[i] - '0';
                if (doubleDigit)
                {
                    d *= 2;
                    if (d > 9) d -= 9;
                }
                sum += d;
                doubleDigit = !doubleDigit;
            }
            return (10 - (sum % 10)) % 10;
        }

        public static bool IsValidStudentNumber(string studentNumber)
        {
            if (string.IsNullOrEmpty(studentNumber) || studentNumber.Length != 9 || !studentNumber.All(char.IsDigit))
                return false;

            string baseDigits = studentNumber[..8];
            int providedCheck = studentNumber[8] - '0';
            return ComputeCheckDigit(baseDigits) == providedCheck;
        }
    }
}