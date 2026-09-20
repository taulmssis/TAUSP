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
        private readonly IAnnouncementService _announcementService;
        private readonly IEnrollmentService _enrollmentService;
        
        public InstructorMeController(
            IInstructorService instructorService,
            ICalendarService calendarService,
            IAnnouncementService announcementService,
            IEnrollmentService enrollmentService)
        {
            _instructorService = instructorService;
            _calendarService = calendarService;
            _announcementService = announcementService;
            _enrollmentService = enrollmentService;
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
        [HttpGet("my-courses/{sectionId}/dropped-students")]
        public async Task<IActionResult> GetMyCourseDroppedStudents(int sectionId, CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _instructorService.GetMySectionDroppedStudentsAsync(caller.PersonId, sectionId, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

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

        // Own notification feed - the staff counterpart of GET /api/students/me/announcements.
        // Scoped to what this person is actually a recipient of (university-wide, their
        // department, sections they're staffed on) with a per-person IsRead flag, unlike
        // GET /api/announcements which is the unscoped management list. personId always
        // comes from the JWT, never a route parameter.
        [HttpGet("announcements")]
        public async Task<IActionResult> GetMyAnnouncements(CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _announcementService.GetAnnouncementsForStaffAsync(caller.PersonId, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        [HttpPut("announcements/{id:int}/read")]
        public async Task<IActionResult> MarkAnnouncementRead(int id, CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _announcementService.MarkAnnouncementReadForStaffAsync(id, caller.PersonId, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        [HttpPut("announcements/read-all")]
        public async Task<IActionResult> MarkAllAnnouncementsRead(CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _announcementService.MarkAllAnnouncementsReadForStaffAsync(caller.PersonId, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(new { marked = result.Data });
        }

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

        // --- Department Head registration approval ---

        [Authorize(Roles = "DepartmentHead")]
        [HttpGet("department/registrations/pending")]
        public async Task<IActionResult> GetPendingRegistrations(CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _instructorService.GetPendingRegistrationsForManagedDepartmentAsync(caller.PersonId, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        [Authorize(Roles = "DepartmentHead")]
        [HttpPost("department/registrations/{enrollmentId}/accept")]
        public async Task<IActionResult> AcceptRegistration(int enrollmentId, CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _enrollmentService.AcceptRegistrationAsync(caller, enrollmentId, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        [Authorize(Roles = "DepartmentHead")]
        [HttpPost("department/registrations/{enrollmentId}/decline")]
        public async Task<IActionResult> DeclineRegistration(int enrollmentId, CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _enrollmentService.DeclineRegistrationAsync(caller, enrollmentId, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        // Undoes an Accept made by mistake, back to pending (frees the seat again).
        [Authorize(Roles = "DepartmentHead")]
        [HttpPost("department/registrations/{enrollmentId}/cancel")]
        public async Task<IActionResult> CancelAcceptance(int enrollmentId, CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _enrollmentService.CancelAcceptanceAsync(caller, enrollmentId, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        [Authorize(Roles = "DepartmentHead")]
        [HttpPost("department/registrations/sections/{sectionId}/accept-all")]
        public async Task<IActionResult> AcceptAllForSection(int sectionId, CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _enrollmentService.AcceptAllForSectionAsync(caller, sectionId, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        // --- Department Head drop-request approval ---

        [Authorize(Roles = "DepartmentHead")]
        [HttpGet("department/withdrawals/pending")]
        public async Task<IActionResult> GetPendingWithdrawals(CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _instructorService.GetPendingWithdrawalsForManagedDepartmentAsync(caller.PersonId, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        [Authorize(Roles = "DepartmentHead")]
        [HttpPost("department/withdrawals/{enrollmentId}/accept")]
        public async Task<IActionResult> AcceptWithdrawal(int enrollmentId, CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _enrollmentService.AcceptWithdrawalAsync(caller, enrollmentId, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        [Authorize(Roles = "DepartmentHead")]
        [HttpPost("department/withdrawals/{enrollmentId}/decline")]
        public async Task<IActionResult> DeclineWithdrawal(int enrollmentId, CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _enrollmentService.DeclineWithdrawalAsync(caller, enrollmentId, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }
    }
}