using Microsoft.AspNetCore.Mvc;
using TAUPortal.Models.Enums;

namespace TAUPortal.Models.Common
{
    public static class ServiceResultExtensions
    {
        public static IActionResult ToActionResult<T>(this ControllerBase controller, ServiceResult<T> result)
        {
            return result.ErrorType switch
            {
                ErrorType.NotFound => controller.NotFound(
                    new ErrorResponse
                    {
                        Error = "NotFound",
                        Message = result.ErrorMessage ?? "Resource not found."
                    }),

                ErrorType.Validation => controller.BadRequest(
                    new ErrorResponse
                    {
                        Error = "ValidationError",
                        Message = result.ErrorMessage ?? "Invalid request."
                    }),

                ErrorType.Conflict => controller.Conflict(
                    new ErrorResponse
                    {
                        Error = "Conflict",
                        Message = result.ErrorMessage ?? "Request conflicts with current state."
                    }),

                ErrorType.Unauthorized => controller.Unauthorized(
                    new ErrorResponse
                    {
                        Error = "Unauthorized",
                        Message = result.ErrorMessage ?? "Authentication required."
                    }),

                ErrorType.Forbidden => controller.StatusCode(
                    StatusCodes.Status403Forbidden,
                    new ErrorResponse
                    {
                        Error = "Forbidden",
                        Message = result.ErrorMessage ?? "Access denied."
                    }),

                _ => controller.StatusCode(
                    StatusCodes.Status500InternalServerError,
                    new ErrorResponse
                    {
                        Error = "InternalServerError",
                        Message = "An unexpected error occurred."
                    })
            };
        }
    }
}

