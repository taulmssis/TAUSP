using System.Security.Claims;
using TAUPortal.Interfaces;
using TAUPortal.Models.Enums;

namespace TAUPortal.Middleware
{
    // Records the 403s that AuditingAuthorizationMiddlewareResultHandler cannot
    // see: the AccessGuard-driven "right role, wrong resource" denials that
    // business logic returns itself (ServiceResult { ErrorType.Forbidden } ->
    // ToActionResult -> a plain 403), rather than a role/policy check failing.
    //
    // Placement is what makes this safe to run alongside the other handler
    // without double-logging. Registered AFTER app.UseAuthorization(), this
    // middleware structurally never observes a framework-level denial: the
    // default authorization handler short-circuits the pipeline on Forbidden
    // and never calls next(), so nothing registered later ever sees that
    // request. Everything this middleware does see already passed the
    // [Authorize] check and reached a controller, so the split with the other
    // handler is exact.
    public class ResourceAccessAuditMiddleware
    {
        private readonly RequestDelegate _next;

        public ResourceAccessAuditMiddleware(RequestDelegate next)
        {
            _next = next;
        }

        // IAuditLogService is scoped, so it is resolved per request here
        // rather than through the constructor.
        public async Task InvokeAsync(HttpContext context, IAuditLogService auditLogService)
        {
            await _next(context);

            if (context.Response.StatusCode != StatusCodes.Status403Forbidden)
                return;

            var userIdClaim = context.User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            int? userId = int.TryParse(userIdClaim, out var id) ? id : null;

            // Deliberately CancellationToken.None: a denial should still be
            // recorded even if the caller drops the connection right after
            // seeing the 403 -- hanging up must not be a way to dodge the trail.
            await auditLogService.LogAsync(
                AuditEventType.ResourceAccessDenied,
                userId,
                $"{context.Request.Method} {context.Request.Path}: denied by business logic (right role, wrong resource).",
                context.Connection.RemoteIpAddress?.ToString(),
                CancellationToken.None);
        }
    }
}
