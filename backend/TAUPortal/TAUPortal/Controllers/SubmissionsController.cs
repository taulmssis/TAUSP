// Controllers/SubmissionsController.cs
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

        [HttpPost("{enrollmentId}")]
        public async Task<IActionResult> Submit(int assignmentId, int enrollmentId, [FromForm] SubmissionUploadDto dto)
        {
            var result = await _submissionService.SubmitAsync(assignmentId, enrollmentId, dto);
            return this.ToActionResult(result);
        }

        [HttpGet("{enrollmentId}")]
        public async Task<IActionResult> GetForStudent(int assignmentId, int enrollmentId)
        {
            var result = await _submissionService.GetForStudentAsync(assignmentId, enrollmentId);
            return this.ToActionResult(result);
        }

        [HttpGet]
        public async Task<IActionResult> GetAll(int assignmentId)
        {
            var result = await _submissionService.GetAllForAssignmentAsync(assignmentId);
            return this.ToActionResult(result);
        }
    }
}