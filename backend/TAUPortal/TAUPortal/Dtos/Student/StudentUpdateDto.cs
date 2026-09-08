using System.ComponentModel.DataAnnotations;

namespace TAUPortal.Dtos.Student
{
    public record StudentUpdateDto(
        DateOnly? AdmissionDate,
        int? DepartmentID,
        decimal? CurrentCGPA,
        [Range(1, 4)] int? YearOfStudy,
        bool? IsGraduated
        );
}