// Controllers/StudentMeController.cs
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.IdentityModel.Tokens.Jwt;
using TAUPortal.Dtos.Grading;
using TAUPortal.Dtos.Submission;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;

namespace TAUPortal.Controllers
{
    [ApiController]
    [Route("api/students/me")]
    [Authorize(Roles = "Student")]
    public class StudentMeController : ControllerBase
    {
        private readonly IStudentService _studentService;
        private readonly IEnrollmentService _enrollmentService;
        private readonly ICalendarService _calendarService;
        private readonly ISubmissionService _submissionService;
        private readonly IAnnouncementService _announcementService;
        private readonly IAssessmentResultService _assessmentResultService;
        private readonly IGradingService _gradingService;
        private readonly ITranscriptService _transcriptService;

        public StudentMeController(
            IStudentService studentService,
            IEnrollmentService enrollmentService,
            ICalendarService calendarService,
            ISubmissionService submissionService,
            IAnnouncementService announcementService,
            IAssessmentResultService assessmentResultService,
            IGradingService gradingService,
            ITranscriptService transcriptService)
        {
            _studentService = studentService;
            _enrollmentService = enrollmentService;
            _calendarService = calendarService;
            _submissionService = submissionService;
            _announcementService = announcementService;
            _assessmentResultService = assessmentResultService;
            _gradingService = gradingService;
            _transcriptService = transcriptService;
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

            var result = await _studentService.GetStudentByPersonIdAsync(caller.PersonId, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        [HttpGet("profile/calendar")]
        public async Task<IActionResult> GetMyCalendar(CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var student = await ResolveMyStudentIdAsync(caller, ct);
            if (!student.Success) return this.ToActionResult(student);

            var result = await _calendarService.GetStudentCalendarAsync(student.Data, caller, null, null, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        [HttpGet("enrollment")]
        public Task<IActionResult> GetMyEnrollment(CancellationToken ct) => GetMyEnrollmentsAsync(ct);

        [HttpGet("dashboard/courses")]
        public Task<IActionResult> GetMyDashboardCourses(CancellationToken ct) => GetMyEnrollmentsAsync(ct);

        private async Task<IActionResult> GetMyEnrollmentsAsync(CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var student = await ResolveMyStudentIdAsync(caller, ct);
            if (!student.Success) return this.ToActionResult(student);

            var result = await _enrollmentService.GetEnrollmentsByStudentAsync(student.Data, caller, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        [HttpGet("enrollment/available")]
        public async Task<IActionResult> GetAvailableSections([FromQuery] int semesterId, CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _enrollmentService.GetAvailableSectionsForSelfAsync(caller, semesterId, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        [HttpGet("dashboard/courses/{enrollmentId}")]
        public async Task<IActionResult> GetMyDashboardCourseDetail(int enrollmentId, CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _enrollmentService.GetEnrollmentByIdAsync(enrollmentId, caller, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        [HttpGet("dashboard/courses/{enrollmentId}/grades")]
        public async Task<IActionResult> GetMyGrades(int enrollmentId, CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var resultsResult = await _assessmentResultService.GetForEnrollmentAsync(enrollmentId, caller, ct);
            if (!resultsResult.Success) return this.ToActionResult(resultsResult);

            // No section grade recorded yet is expected mid-semester, not an error for this
            // endpoint - only surface it as a null final grade, not a failed request.
            var gradeResult = await _gradingService.GetSectionGradeAsync(enrollmentId, caller, ct);
            var finalLetterGrade = gradeResult.Success ? gradeResult.Data!.LetterGrade : null;

            return Ok(new MyGradesDto(enrollmentId, resultsResult.Data!, finalLetterGrade));
        }

        [HttpPost("dashboard/courses/{enrollmentId}/assignments/{assignmentId}/submit")]
        public async Task<IActionResult> SubmitAssignment(
            int enrollmentId, int assignmentId, [FromForm] SubmissionUploadDto dto, CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _submissionService.SubmitAsync(assignmentId, enrollmentId, dto, caller, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        [HttpGet("dashboard/courses/{enrollmentId}/assignments/{assignmentId}/submission")]
        public async Task<IActionResult> GetMySubmission(
            int enrollmentId, int assignmentId, CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _submissionService.GetForStudentAsync(assignmentId, enrollmentId, caller, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        [HttpGet("transcript")]
        public async Task<IActionResult> GetMyTranscript(CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var student = await ResolveMyStudentIdAsync(caller, ct);
            if (!student.Success) return this.ToActionResult(student);

            var result = await _transcriptService.GetTranscriptAsync(student.Data, caller, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        [HttpGet("announcements")]
        public async Task<IActionResult> GetMyAnnouncements(CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var student = await ResolveMyStudentIdAsync(caller, ct);
            if (!student.Success) return this.ToActionResult(student);

            var result = await _announcementService.GetAnnouncementsForStudentAsync(student.Data, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        [HttpPut("announcements/{id}/read")]
        public async Task<IActionResult> MarkAnnouncementRead(int id, CancellationToken ct)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var student = await ResolveMyStudentIdAsync(caller, ct);
            if (!student.Success) return this.ToActionResult(student);

            var result = await _announcementService.MarkAnnouncementReadForStudentAsync(id, student.Data, ct);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        // Resolves the caller's Student.Id from their PersonId once, so every action that
        // needs "my student row" doesn't repeat the same lookup + not-found handling.
        private async Task<ServiceResult<int>> ResolveMyStudentIdAsync(CallerContext caller, CancellationToken ct)
        {
            var student = await _studentService.GetStudentByPersonIdAsync(caller.PersonId, ct);
            return student.Success
                ? new ServiceResult<int> { Success = true, Data = student.Data!.Id }
                : new ServiceResult<int> { Success = false, ErrorType = student.ErrorType, ErrorMessage = student.ErrorMessage };
        }
    }
}
