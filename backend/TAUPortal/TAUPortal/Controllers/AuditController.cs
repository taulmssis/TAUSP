using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;

namespace TAUPortal.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "Admin")]
    public class AuditController : ControllerBase
    {
        private readonly IAuditLogService _auditLogService;

        public AuditController(IAuditLogService auditLogService)
        {
            _auditLogService = auditLogService;
        }

        // GET: api/audit?eventType=LoginFailed&userId=12&from=...&to=...&ipAddress=...&page=1&pageSize=20
        [HttpGet]
        public async Task<IActionResult> GetAuditLogs(
            [FromQuery] AuditEventType? eventType,
            [FromQuery] int? userId,
            [FromQuery] DateTime? from,
            [FromQuery] DateTime? to,
            [FromQuery] string? ipAddress,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20,
            CancellationToken cancellationToken = default)
        {
            var result = await _auditLogService.QueryAsync(
                eventType,
                userId,
                from,
                to,
                ipAddress,
                page,
                pageSize,
                cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }
    }
}
