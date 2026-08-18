namespace TAUPortal.Dtos.Student
{
    public record StudentUpdateDto(
        DateOnly? AdmissionDate,
        int? DepartmentID,
        decimal? CurrentCGPA
        );
}
