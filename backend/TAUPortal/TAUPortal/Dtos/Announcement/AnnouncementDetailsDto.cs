namespace TAUPortal.Dtos.Announcement
{
    public record AnnouncementDetailsDto(
        int ID,
        string Title,
        string Content,
        string AudienceScope,
        int? SectionID,
        int? DepartmentID,
        DateTime CreatedAt,
        int UserID
    );
}