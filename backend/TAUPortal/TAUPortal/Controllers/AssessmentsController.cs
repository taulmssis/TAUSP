using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Assignment;
using TAUPortal.Interfaces;

namespace TAUPortal.Controllers
{
    [Route("api/assessments")]
    [ApiController]
    public class AssessmentsController : ControllerBase
    {
        private readonly IAssessmentService _assessmentService;

        public AssessmentsController(IAssessmentService assessmentService)
        {
            _assessmentService = assessmentService;
        }

        // GET: api/assessments
        [HttpGet]
        public async Task<ActionResult<List<AssessmentDetailsDto>>> GetAssessments()
        {
            return Ok(await _assessmentService.GetAssessmentsAsync());
        }

        // GET: api/assessments/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<AssessmentDetailsDto>> GetAssessmentById(int id)
        {
            var assessment = await _assessmentService
                .GetAssessmentDetailsAsync(id);

            if (assessment == null)
                return NotFound(new { message = "Assessment not found." });

            return Ok(assessment);
        }

        // GET: api/assessments/section/{sectionId}
        [HttpGet("section/{sectionId}")]
        public async Task<ActionResult<List<AssessmentDetailsDto>>> GetAssessmentsBySectionId(
            int sectionId)
        {
            return Ok(await _assessmentService
                .GetAssessmentsBySectionIdAsync(sectionId));
        }

        // POST: api/assessments/create-assessment
        [HttpPost("create-assessment")]
        public async Task<ActionResult<AssessmentDetailsDto>> CreateAssessment(
            AssessmentCreateDto request)
        {
            var assessment = await _assessmentService
                .CreateAssessmentAsync(request);

            if (assessment == null)
                return BadRequest(new
                {
                    message = "Invalid Section ID."
                });

            return CreatedAtAction(
                nameof(GetAssessmentById),
                new { id = assessment.AssessmentId },
                assessment);
        }

        // PUT: api/assessments/{id}/update
        [HttpPut("{id}/update")]
        public async Task<ActionResult<AssessmentDetailsDto>> UpdateAssessment(
            int id,
            AssessmentUpdateDto request)
        {
            var assessment = await _assessmentService
                .UpdateAssessmentAsync(id, request);

            if (assessment == null)
                return NotFound(new
                {
                    message = "Assessment not found."
                });

            return Ok(assessment);
        }

        // DELETE: api/assessments/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteAssessment(int id)
        {
            var deleted = await _assessmentService
                .DeleteAssessmentAsync(id);

            if (!deleted)
                return NotFound(new
                {
                    message = "Assessment not found."
                });

            return NoContent();
        }
    }
}