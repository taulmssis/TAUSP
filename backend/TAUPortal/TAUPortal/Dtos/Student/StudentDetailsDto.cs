namespace TAUPortal.Dtos.Student
{
    public record StudentDetailsDto( 

        // DTO Model for Student 
        int StudentId,
        string FirstName,
        string LastName,
        string FatherName,
        //string? Username,
        string? UniversityEmail,
        string? Phone,
        DateOnly BirthDate,
        DateOnly AdmissionDate,
        string DepartmentName,
        decimal? CurrentCGPA,
        string? Nationality,
        string? Country,
        string? City,
        string? Address
    );
}
