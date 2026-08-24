using TAUPortal.Dtos.Audit;
using TAUPortal.Models.Common;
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

        Task<ServiceResult<List<AuditLogDto>>> QueryAsync(
            AuditEventType? eventType = null,
            int? userId = null,
            DateTime? from = null,
            DateTime? to = null,
            string? ipAddress = null,
            int page = 1,
            int pageSize = 20,
            CancellationToken cancellationToken = default);
    }
}