namespace TAUPortal.Dtos.Student
{
    public record StudentCreateDto(
        int PersonId,
        DateOnly AdmissionDate,
        int DepartmentId,
        // string? Residency,
        decimal? CurrentCGPA
        );
}
