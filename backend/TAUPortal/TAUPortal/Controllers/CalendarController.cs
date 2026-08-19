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
            return this.ToActionResult(result);
        }
    }
}