namespace TAUPortal.Dtos
{
    public record InstructorDetailsDto(
        int InstructorId,
        int PersonId,
        string FirstName,
        string LastName,
        string FatherName,
        string? UniversityEmail,  
        string? Phone,
        DateOnly BirthDate,
        string DepartmentName
    );
}