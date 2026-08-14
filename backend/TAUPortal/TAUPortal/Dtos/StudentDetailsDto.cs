namespace TAUPortal.Dtos
{
    public record StudentDetailsDto( 

        // DTO Model for Student 

        int StudentId, //auto generate ??
        string FirstName,
        string LastName,
        string FatherName,
        string Username,
        string Email,
        string? Phone,
        DateOnly BirthDate,
        DateOnly AdmissionDate,
        string? Residency,              // questionable // ibo: agree
        string DepartmentName,
        decimal? CurrentCGPA
    );
}
