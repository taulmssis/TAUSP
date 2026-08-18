using System.ComponentModel.DataAnnotations;
using TAUPortal.Models.Enums;

namespace TAUPortal.Dtos.Assignment
{
    public record AssessmentUpdateDto(

        [StringLength(100, MinimumLength = 2)] string? Title,
        [Range(0.01,1.00)] decimal? Weight,
        AssessmentType? Type,
        DateTime? ScheduledStart,
        DateTime? ScheduledEnd
        );
}
