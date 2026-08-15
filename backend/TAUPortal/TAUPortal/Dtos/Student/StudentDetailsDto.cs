namespace TAUPortal.Dtos.Student
{
    public record StudentDetailsDto( 

        // DTO Model for Student 
        int StudentId,
        string FirstName,
        string LastName,
        string FatherName,
        // string? Username,
        string? UniversityEmail,
        string? Phone,
        DateOnly BirthDate,
        DateOnly AdmissionDate,
        // string? Residency,              // hesenbey: questionable // ibo: agree // hesenbey: agree, commented out
        string DepartmentName,
        decimal? CurrentCGPA
    );
}
