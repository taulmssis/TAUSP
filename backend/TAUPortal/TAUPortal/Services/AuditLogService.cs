using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Interfaces;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class AuditLogService : IAuditLogService
    {
        private readonly IDbContextFactory<TAUPortalDbContext> _contextFactory;
        private readonly ILogger<AuditLogService> _logger;

        public AuditLogService(
            IDbContextFactory<TAUPortalDbContext> contextFactory,
            ILogger<AuditLogService> logger)
        {
            _contextFactory = contextFactory;
            _logger = logger;
        }

        public async Task LogAsync(
            AuditEventType eventType,
            int? userId = null,
            string? details = null,
            string? ipAddress = null,
            CancellationToken cancellationToken = default)
        {
            try
            {
                await using var context =
                    await _contextFactory.CreateDbContextAsync(
                        cancellationToken);

                var auditLog = new AuditLog
                {
                    UserID = userId,
                    EventType = eventType,
                    CreatedAt = DateTime.UtcNow,
                    Details = details,
                    IPAddress = ipAddress
                };

                context.AuditLogs.Add(auditLog);

                await context.SaveChangesAsync(cancellationToken);
            }
            catch (Exception ex)
            {
                _logger.LogError(
                    ex,
                    "Failed to write audit log. EventType: {EventType}, UserID: {UserID}, IPAddress: {IPAddress}",
                    eventType,
                    userId,
                    ipAddress);
            }
        }
    }
}