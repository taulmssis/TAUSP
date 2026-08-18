using System.ComponentModel.DataAnnotations;
using TAUPortal.Models.Enums;

namespace TAUPortal.Dtos.Department
{
    public record DepartmentDetailsDto(

        [Required] int DepartmentId,
       
        [Required][StringLength(100, MinimumLength = 2)] string DepartmentName,
        
        [Required][StringLength(100, MinimumLength = 2)] string BelongedUni,
        
        int? DepartmentHeadId,
        
        [Required] int FacultyId,
        
        GradeSystem GradeSystem

    );
}
