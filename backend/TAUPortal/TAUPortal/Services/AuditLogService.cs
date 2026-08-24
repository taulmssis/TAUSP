using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Audit;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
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

        public async Task<ServiceResult<List<AuditLogDto>>> QueryAsync(
            AuditEventType? eventType = null,
            int? userId = null,
            DateTime? from = null,
            DateTime? to = null,
            string? ipAddress = null,
            int page = 1,
            int pageSize = 20,
            CancellationToken cancellationToken = default)
        {
            if (page < 1)
                page = 1;

            // Capped so a filter-less request can't pull the entire table in one page.
            if (pageSize < 1 || pageSize > 100)
                pageSize = 20;

            await using var context =
                await _contextFactory.CreateDbContextAsync(cancellationToken);

            var query = context.AuditLogs.AsNoTracking().AsQueryable();

            if (eventType.HasValue)
                query = query.Where(a => a.EventType == eventType.Value);

            if (userId.HasValue)
                query = query.Where(a => a.UserID == userId.Value);

            if (from.HasValue)
                query = query.Where(a => a.CreatedAt >= from.Value);

            if (to.HasValue)
                query = query.Where(a => a.CreatedAt <= to.Value);

            if (!string.IsNullOrWhiteSpace(ipAddress))
                query = query.Where(a => a.IPAddress == ipAddress);

            var logs = await query
                .OrderByDescending(a => a.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(a => new AuditLogDto(
                    a.ID,
                    a.CreatedAt,
                    a.EventType.ToString(),
                    a.UserID,
                    a.User != null ? a.User.Username : null,
                    a.IPAddress,
                    a.Details))
                .ToListAsync(cancellationToken);

            return new ServiceResult<List<AuditLogDto>> { Success = true, Data = logs };
        }
    }
}