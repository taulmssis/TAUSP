using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Assignment;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;

namespace TAUPortal.Controllers
{
    [Route("api/assessments")]
    [ApiController]
    public class AssessmentsController : ControllerBase
    {
        private readonly IAssessmentService _assessmentService;
        public AssessmentsController(IAssessmentService assessmentService) => _assessmentService = assessmentService;

        // GET: api/assessments
        [Authorize(Roles = "Admin")]
        [HttpGet]
        public async Task<IActionResult> GetAssessments(CancellationToken cancellationToken)
            => Ok(await _assessmentService.GetAssessmentsAsync(cancellationToken));

        // GET: api/assessments/{id}
        [Authorize(Roles = "Instructor, DepartmentHead, Admin")]
        [HttpGet("{id}")]
        public async Task<IActionResult> GetAssessmentById(int id, CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _assessmentService.GetAssessmentDetailsAsync(id, caller, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // GET: api/assessments/section/{sectionId}
        // Students need this to see their own section's assignments/exams (see AssessmentService for the enrollment check).
        [Authorize(Roles = "Student, Instructor, DepartmentHead, Admin")]
        [HttpGet("section/{sectionId}")]
        public async Task<IActionResult> GetAssessmentsBySectionId(int sectionId, CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _assessmentService.GetAssessmentsBySectionIdAsync(sectionId, caller, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // POST: api/assessments
        [Authorize(Roles = "Instructor, DepartmentHead, Admin")]
        [HttpPost]
        public async Task<IActionResult> CreateAssessment(AssessmentCreateDto request, CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _assessmentService.CreateAssessmentAsync(request, caller, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return CreatedAtAction(nameof(GetAssessmentById), new { id = result.Data!.AssessmentId }, result.Data);
        }

        // PUT: api/assessments/{id}
        [Authorize(Roles = "Instructor, DepartmentHead, Admin")]
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateAssessment(int id, AssessmentUpdateDto request, CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _assessmentService.UpdateAssessmentAsync(id, request, caller, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // DELETE: api/assessments/{id}
        [Authorize(Roles = "Instructor, DepartmentHead, Admin")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteAssessment(int id, CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _assessmentService.DeleteAssessmentAsync(id, caller, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }
    }
}
