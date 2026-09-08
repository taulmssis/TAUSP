using System.ComponentModel.DataAnnotations;

namespace TAUPortal.Dtos.Student
{
    public record StudentCreateDto(
        int PersonId,
        DateOnly AdmissionDate,
        int DepartmentId,
        decimal? CurrentCGPA,
        [Range(1, 4)] int YearOfStudy
        );
}


