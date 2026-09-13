using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.IdentityModel.Tokens.Jwt;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;

namespace TAUPortal.Controllers
{
    [ApiController]
    [Route("api/instructors/me")]
    [Authorize(Roles = "Instructor,DepartmentHead")]
    public class InstructorMeController : ControllerBase
    {
        private readonly IInstructorService _instructorService;
        private readonly ICalendarService _calendarService;

        public InstructorMeController(IInstructorService instructorService, ICalendarService calendarService)
        {
            _instructorService = instructorService;
            _calendarService = calendarService;
        }

        [HttpGet]
        public IActionResult GetMe()
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            return Ok(new
            {
                PersonId = caller.PersonId,
                Username = User.FindFirst(JwtRegisteredClaimNames.Name)?.Value,
                IsAdmin = caller.IsAdmin
            });
        }

        [HttpGet("profile")]
        public async Task<IActionResult> GetMyProfile(CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _instructorService.GetInstructorByPersonIdAsync(caller.PersonId, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        [HttpGet("my-courses")]
        public async Task<IActionResult> GetMyCourses(CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _instructorService.GetMySectionsAsync(caller.PersonId, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        [HttpGet("my-courses/{sectionId}/students")]
        public async Task<IActionResult> GetMyCourseStudents(int sectionId, CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _instructorService.GetMySectionStudentsAsync(caller.PersonId, sectionId, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        // Own calendar feed - every SectionMeeting occurrence for the sections this caller
        // personally teaches, plus every AssignmentDeadline/Assessment on those sections.
        // Self-scoped only (personId from the JWT, never a route param), mirroring how
        // StudentMeController exposes GetStudentCalendarAsync for the signed-in student.
        [HttpGet("calendar")]
        public async Task<IActionResult> GetMyCalendar(
            [FromQuery] DateOnly? from,
            [FromQuery] DateOnly? to,
            CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _calendarService.GetInstructorCalendarAsync(caller.PersonId, from, to, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        // --- DepartmentHead-only: managed-department scope ---
        // (class-level Roles already requires Instructor-or-DepartmentHead; the extra
        // attribute here narrows these four actions down to DepartmentHead only, matching
        // what InstructorService.ResolveManagedDepartmentIdAsync already enforces server-side.)

        [Authorize(Roles = "DepartmentHead")]
        [HttpGet("department/courses")]
        public async Task<IActionResult> GetManagedDepartmentCourses(CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _instructorService.GetMyManagedDepartmentCoursesAsync(caller.PersonId, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        [Authorize(Roles = "DepartmentHead")]
        [HttpGet("department/sections")]
        public async Task<IActionResult> GetManagedDepartmentSections(CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _instructorService.GetMyManagedDepartmentSectionsAsync(caller.PersonId, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        [Authorize(Roles = "DepartmentHead")]
        [HttpGet("department/instructors")]
        public async Task<IActionResult> GetManagedDepartmentInstructors(CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _instructorService.GetMyManagedDepartmentInstructorsAsync(caller.PersonId, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        [Authorize(Roles = "DepartmentHead")]
        [HttpGet("department/students")]
        public async Task<IActionResult> GetManagedDepartmentStudents(CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _instructorService.GetMyManagedDepartmentStudentsAsync(caller.PersonId, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }
    }
}
