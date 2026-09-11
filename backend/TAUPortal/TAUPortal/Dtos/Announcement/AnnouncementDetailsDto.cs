using TAUPortal.Models.Enums;

namespace TAUPortal.Dtos.Announcement
{
    public record AnnouncementDetailsDto(
        int ID,
        string Title,
        string Content,
        AnnouncementScope AudienceScope,
        int? SectionID,
        int? DepartmentID,
        DateTime CreatedAt,
        int UserID,
        string? AuthorName = null,
        string? ScopeLabel = null,
        bool IsRead = false
    );
}
