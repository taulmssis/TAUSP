using TAUPortal.Models.Enums;

namespace TAUPortal.Dtos.Announcement
{
    public record AnnouncementCreateDto(
        string Title,
        string Content,
        AnnouncementScope AudienceScope,
        int? SectionID,
        int? DepartmentID
    );
}