using System.Security.Claims;

namespace TAUPortal.Services
{
    internal static class AuditContextExtensions
    {
        public static int? GetUserId(this IHttpContextAccessor accessor)
        {
            var claim = accessor.HttpContext?.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return int.TryParse(claim, out var userId) ? userId : null;
        }

        public static string? GetIpAddress(this IHttpContextAccessor accessor)
            => accessor.HttpContext?.Connection.RemoteIpAddress?.ToString();
    }
}
