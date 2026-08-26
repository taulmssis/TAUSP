using TAUPortal.Models.Enums;

namespace TAUPortal.Dtos.Department
{
    public record DepartmentUpdateDto(
        string? DepartmentName,
        string? BelongedUni,
        int? UniversityID,
        int? DepartmentHeadId,
        int? FacultyId,
        GradeSystem? GradeSystem
    );
}