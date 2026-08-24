using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Authorization.Policy;
using System.Security.Claims;
using TAUPortal.Interfaces;
using TAUPortal.Models.Enums;

namespace TAUPortal.Middleware
{
    public class AuditingAuthorizationMiddlewareResultHandler : IAuthorizationMiddlewareResultHandler
    {
        private readonly AuthorizationMiddlewareResultHandler _defaultHandler = new();

        public async Task HandleAsync(
            RequestDelegate next,
            HttpContext context,
            AuthorizationPolicy policy,
            PolicyAuthorizationResult authorizeResult)
        {
            if (authorizeResult.Forbidden)
            {
                var auditLogService = context.RequestServices.GetRequiredService<IAuditLogService>();

                var userIdClaim = context.User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                int? userId = int.TryParse(userIdClaim, out var id) ? id : null;

                await auditLogService.LogAsync(
                    AuditEventType.AuthorizationDenied,
                    userId,
                    $"{context.Request.Method} {context.Request.Path}: access denied (insufficient role).",
                    context.Connection.RemoteIpAddress?.ToString(),
                    context.RequestAborted);
            }

            await _defaultHandler.HandleAsync(next, context, policy, authorizeResult);
        }
    }
}