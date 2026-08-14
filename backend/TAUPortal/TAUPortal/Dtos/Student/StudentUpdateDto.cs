namespace TAUPortal.Dtos.Student
{
    public record StudentUpdateDto(
        DateOnly? AdmissionDate,
        int? DepartmentID,
        string? Residency,
        decimal? CurrentCGPA
        );
}
