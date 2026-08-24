using TAUPortal.Models.Enums;

namespace TAUPortal.Interfaces
{
    public interface IAuditLogService
    {
        Task LogAsync(
            AuditEventType eventType,
            int? userId = null,
            string? details = null,
            string? ipAddress = null,
            CancellationToken cancellationToken = default);
    }
}