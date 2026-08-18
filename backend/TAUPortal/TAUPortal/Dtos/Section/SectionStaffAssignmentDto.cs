using System.ComponentModel.DataAnnotations;

namespace TAUPortal.Dtos.Section
{
    public record SectionStaffAssignmentDto(
        [Range(1, int.MaxValue)] int PersonID, 
        [Required] string Role
    );
}
