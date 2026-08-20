using TAUPortal.Models.Enums;

namespace TAUPortal.Dtos.Announcement
{
    public record AnnouncementUpdateDto(
        string Title,
        string Content,
        AnnouncementScope AudienceScope,
        int? SectionID,
        int? DepartmentID
    );
}