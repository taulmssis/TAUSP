namespace TAUPortal.Dtos
{
    public record InstructorDetailsDto(
        int InstructorId,
        string FirstName,
        string LastName,
        string FatherName,
        string? UniversityEmail,  
        string? Phone,
        DateOnly BirthDate,
        string DepartmentName,
        int DepartmentID
    );
}