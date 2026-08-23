using Microsoft.AspNetCore.Mvc;
using TAUPortal.Models.Enums;

namespace TAUPortal.Models.Common
{

    public sealed record CallerContext(int PersonId, bool IsAdmin);

    public static class ControllerCallerExtensions
    {
        public static CallerContext? GetCaller(this ControllerBase controller)
        {
            var personIdClaim = controller.User.FindFirst("PersonID")?.Value;

            if (personIdClaim == null || !int.TryParse(personIdClaim, out var personId))
                return null;

            return new CallerContext(
                personId,
                controller.User.IsInRole(nameof(RoleType.Admin)));
        }
    }
}
