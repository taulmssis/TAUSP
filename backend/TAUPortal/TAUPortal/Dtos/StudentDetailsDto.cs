namespace TAUPortal.Dtos
{
    public record StudentDetailsDto(
        int StudentId,
        string FirstName,
        string LastName,
        string FatherName,
        string Username,
        string Email,
        string? Phone,
        DateOnly BirthDate,
        DateOnly AdmissionDate,
        string? Residency,
        string DepartmentName,
        decimal? CurrentCGPA
    );
}
