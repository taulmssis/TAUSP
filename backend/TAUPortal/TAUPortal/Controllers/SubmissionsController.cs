using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Submission;
using TAUPortal.Interfaces;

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
            try
            {
                var result = await _submissionService.SubmitAsync(assignmentId, enrollmentId, dto);
                return Ok(result);
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(ex.Message);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpGet("{enrollmentId}")]
        public async Task<IActionResult> GetForStudent(int assignmentId, int enrollmentId)
        {
            var result = await _submissionService.GetForStudentAsync(assignmentId, enrollmentId);
            return result is null ? NotFound() : Ok(result);
        }

        [HttpGet]
        public async Task<IActionResult> GetAll(int assignmentId)
        {
            var result = await _submissionService.GetAllForAssignmentAsync(assignmentId);
            return Ok(result);
        }
    }
}