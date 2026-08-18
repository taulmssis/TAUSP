using System.ComponentModel.DataAnnotations;
using TAUPortal.Models.Enums;

namespace TAUPortal.Dtos.Assessment
{
    public record AssessmentCreateDto(

        [Required] int SectionId,
        [Required] AssessmentType Type,
        [Required][StringLength(100, MinimumLength = 2)] string Title,
        [Range(0.01,1.00)] decimal Weight, 
        DateTime ScheduledStart,
        DateTime ScheduledEnd
        );
        

}
