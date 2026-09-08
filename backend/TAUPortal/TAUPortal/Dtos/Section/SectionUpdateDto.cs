using System.ComponentModel.DataAnnotations;

namespace TAUPortal.Dtos.Section
{
    public class SectionUpdateDto
    {
        [Required, MaxLength(20)]
        public string SectionCode { get; set; } = string.Empty;

        [Range(1, 500)]
        public int Capacity { get; set; }
        public List<SectionMeetingDto> Meetings { get; set; } = new();
    }
}