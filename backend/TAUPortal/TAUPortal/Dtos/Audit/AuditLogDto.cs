namespace TAUPortal.Dtos.Audit
{
    public record AuditLogDto(
        long ID,
        DateTime CreatedAt,
        string EventType,
        int? UserID,
        string? Username,
        string? IPAddress,
        string? Details
    );
}
