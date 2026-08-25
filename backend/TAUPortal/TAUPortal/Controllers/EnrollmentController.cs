using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Enrollment;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;

namespace TAUPortal.Controllers
{
    [Route("api/enrollments")]
    [ApiController]
    [Authorize]
    public class EnrollmentController : ControllerBase
    {
        private readonly IEnrollmentService _enrollmentService;
        public EnrollmentController(IEnrollmentService enrollmentService) => _enrollmentService = enrollmentService;

        [HttpGet]
        [Authorize(Roles = "Admin,Instructor,DepartmentHead")]
        public async Task<IActionResult> GetEnrollments(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20,
            CancellationToken cancellationToken = default)
        {
            var result = await _enrollmentService.GetEnrollmentsAsync(page, pageSize, cancellationToken);
            return Ok(result.Data);
        }

        [HttpGet("by-section/{sectionId}")]
        [Authorize(Roles = "Admin,Instructor,DepartmentHead")]
        public async Task<IActionResult> GetBySection(int sectionId, CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _enrollmentService.GetEnrollmentsBySectionAsync(sectionId, caller, cancellationToken);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        [HttpGet("by-student/{studentId}")]
        [Authorize(Roles = "Admin,Instructor,DepartmentHead,Student")]
        public async Task<IActionResult> GetByStudent(int studentId, CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _enrollmentService.GetEnrollmentsByStudentAsync(studentId, caller, cancellationToken);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        [HttpGet("{id}")]
        [Authorize]
        public async Task<IActionResult> GetEnrollmentById(int id, CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _enrollmentService.GetEnrollmentByIdAsync(id, caller, cancellationToken);
            if (!result.Success) return this.ToActionResult(result);
            return Ok(result.Data);
        }

        [HttpPost]
        [Authorize(Roles = "Student")]
        public async Task<IActionResult> CreateEnrollment(
            EnrollmentCreateDto request,
            CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _enrollmentService.CreateEnrollmentForSelfAsync(caller, request, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return CreatedAtAction(
                nameof(GetEnrollmentById),
                new { id = result.Data!.EnrollmentId },
                result.Data
            );
        }

        [HttpPut("{id}/withdraw")]
        [Authorize(Roles = "Student")]
        public async Task<IActionResult> WithdrawEnrollment(int id, CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null) return Unauthorized();

            var result = await _enrollmentService.WithdrawEnrollmentForSelfAsync(caller, id, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }
    }
}
