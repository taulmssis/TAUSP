namespace TAUPortal.Dtos
{
    public record InstructorDetailsDto(
        int InstructorId,
        string FirstName,
        string LastName,
        string FatherName,
        string? Username,
        string? UniversityEmail,  
        string? Phone,
        DateOnly BirthDate,
        string DepartmentName
    );
}