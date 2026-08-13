namespace TAUPortal.Dtos
{
    public record StudentDetailsDto( 

        // DTO Model for Student

        int StudentId,
        string FirstName,
        string LastName,
        string FatherName,
        string Username,
        string Email,
        string? Phone,
        DateOnly BirthDate,
        DateOnly AdmissionDate,
        string? Residency,              // questionable
        string DepartmentName,
        decimal? CurrentCGPA
    );
}
