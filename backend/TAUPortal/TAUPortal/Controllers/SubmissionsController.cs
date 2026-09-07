// Controllers/SubmissionsController.cs
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Submission;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;

namespace TAUPortal.Controllers
{
    [ApiController]
    [Route("api/assignments/{assignmentId}/submissions")]
    public class SubmissionsController : ControllerBase
    {
        private readonly ISubmissionService _submissionService;

        public SubmissionsController(ISubmissionService submissionService)
        {
            _submissionService = submissionService;
        }

        [Authorize(Roles = "Student, Instructor, DepartmentHead, Admin")]
        [HttpPost("{enrollmentId}")]
        public async Task<IActionResult> Submit(
            int assignmentId,
            int enrollmentId,
            [FromForm] SubmissionUploadDto dto,
            CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _submissionService.SubmitAsync(assignmentId, enrollmentId, dto, caller, cancellationToken);
            return this.ToActionResult(result);
        }

        [Authorize(Roles = "Student, Instructor, DepartmentHead, Admin")]
        [HttpGet("{enrollmentId}")]
        public async Task<IActionResult> GetForStudent(
            int assignmentId,
            int enrollmentId,
            CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _submissionService.GetForStudentAsync(assignmentId, enrollmentId, caller, cancellationToken);
            return this.ToActionResult(result);
        }

        [Authorize(Roles = "Instructor, DepartmentHead, Admin")]
        [HttpGet]
        public async Task<IActionResult> GetAll(
            int assignmentId,
            CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _submissionService.GetAllForAssignmentAsync(assignmentId, caller, cancellationToken);
            return this.ToActionResult(result);
        }

        [Authorize(Roles = "Student, Instructor, DepartmentHead, Admin")]
        [HttpGet("{enrollmentId}/file")]
        public async Task<IActionResult> DownloadFile(
            int assignmentId,
            int enrollmentId,
            CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _submissionService.GetSubmissionFileAsync(assignmentId, enrollmentId, caller, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return PhysicalFile(result.Data!.PhysicalPath, "application/octet-stream", result.Data.DownloadName, enableRangeProcessing: true);
        }

        [Authorize(Roles = "Student, Instructor, DepartmentHead, Admin")]
        [HttpDelete("{enrollmentId}")]
        public async Task<IActionResult> Delete(
            int assignmentId,
            int enrollmentId,
            CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _submissionService.DeleteAsync(assignmentId, enrollmentId, caller, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return NoContent();
        }
    }
}
