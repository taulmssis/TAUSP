namespace TAUPortal.Dtos
{
    public record InstructorDetailsDto(
        int InstructorId,
        // Added so callers (e.g. section staff assignment, which needs a Person ID,
        // not an Instructor ID) don't have to make a second round trip to look this up.
        int PersonID,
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