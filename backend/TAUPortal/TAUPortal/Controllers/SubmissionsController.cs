// Controllers/SubmissionsController.cs
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Submission;
using TAUPortal.Interfaces;
using TAUPortal.Models.Enums;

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
            return ToActionResult(result);
        }

        [HttpGet("{enrollmentId}")]
        public async Task<IActionResult> GetForStudent(int assignmentId, int enrollmentId)
        {
            var result = await _submissionService.GetForStudentAsync(assignmentId, enrollmentId);
            return ToActionResult(result);
        }

        [HttpGet]
        public async Task<IActionResult> GetAll(int assignmentId)
        {
            var result = await _submissionService.GetAllForAssignmentAsync(assignmentId);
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