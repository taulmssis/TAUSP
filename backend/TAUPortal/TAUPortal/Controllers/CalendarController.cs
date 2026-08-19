// Controllers/CalendarController.cs
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;

namespace TAUPortal.Controllers
{
    [ApiController]
    [Route("api/students/{studentId}/calendar")]
    public class CalendarController : ControllerBase
    {
        private readonly ICalendarService _calendarService;

        public CalendarController(ICalendarService calendarService)
        {
            _calendarService = calendarService;
        }

        [HttpGet]
        public async Task<IActionResult> Get(int studentId)
        {
            var result = await _calendarService.GetStudentCalendarAsync(studentId);
            return ToActionResult(result);
        }

        private IActionResult ToActionResult<T>(ServiceResult<T> result)
        {
            if (result.Success)
                return Ok(result.Data);

            return result.ErrorType switch
            {
                ErrorType.NotFound => NotFound(result.ErrorMessage),
                ErrorType.Validation => BadRequest(result.ErrorMessage),
                ErrorType.Conflict => Conflict(result.ErrorMessage),
                ErrorType.Unauthorized => Unauthorized(result.ErrorMessage),
                ErrorType.Forbidden => Forbid(result.ErrorMessage ?? string.Empty),
                _ => StatusCode(500, result.ErrorMessage)
            };
        }
    }
}