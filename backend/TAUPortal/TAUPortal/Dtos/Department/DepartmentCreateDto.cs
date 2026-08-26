using System.ComponentModel.DataAnnotations;
using TAUPortal.Models.Enums;

namespace TAUPortal.Dtos.Department
{
    public record DepartmentCreateDto(
        [Required][StringLength(100, MinimumLength = 2)]  string DepartmentName,
        [Required][StringLength(100, MinimumLength = 2)] string BelongedUni,
        int? DepartmentHeadId,
        int UniversityID,
        [Required] int FacultyId,
        [Required] GradeSystem GradeSystem
        );
}
