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
        [HttpGet]
        public async Task<IActionResult> GetAssessments(CancellationToken cancellationToken)
            => Ok(await _assessmentService.GetAssessmentsAsync(cancellationToken));

        // GET: api/assessments/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> GetAssessmentById(int id, CancellationToken cancellationToken)
        {
            var result = await _assessmentService.GetAssessmentDetailsAsync(id, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // GET: api/assessments/section/{sectionId}
        [HttpGet("section/{sectionId}")]
        public async Task<IActionResult> GetAssessmentsBySectionId(int sectionId, CancellationToken cancellationToken)
            => Ok(await _assessmentService.GetAssessmentsBySectionIdAsync(sectionId, cancellationToken));

        // POST: api/assessments
        [HttpPost]
        public async Task<IActionResult> CreateAssessment(AssessmentCreateDto request, CancellationToken cancellationToken)
        {
            var result = await _assessmentService.CreateAssessmentAsync(request, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return CreatedAtAction(nameof(GetAssessmentById), new { id = result.Data!.AssessmentId }, result.Data);
        }

        // PUT: api/assessments/{id}
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateAssessment(int id, AssessmentUpdateDto request, CancellationToken cancellationToken)
        {
            var result = await _assessmentService.UpdateAssessmentAsync(id, request, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // DELETE: api/assessments/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteAssessment(int id, CancellationToken cancellationToken)
        {
            var result = await _assessmentService.DeleteAssessmentAsync(id, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }
    }
}
