using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Grading;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;

namespace TAUPortal.Controllers
{
    [ApiController]
    [Route("api")]
    public class GradingController : ControllerBase
    {
        private readonly IAssessmentResultService _resultService;
        private readonly IGradingService _gradingService;

        public GradingController(IAssessmentResultService resultService, IGradingService gradingService)
        {
            _resultService = resultService;
            _gradingService = gradingService;
        }

        [HttpPost("assessments/{assessmentId}/results")]
        public async Task<IActionResult> UpsertResult(int assessmentId, AssessmentResultUpsertDto dto)
        {
            var result = await _resultService.UpsertAsync(assessmentId, dto);
            return ToActionResult(result);
        }

        [HttpGet("assessments/{assessmentId}/results")]
        public async Task<IActionResult> GetResults(int assessmentId)
        {
            var result = await _resultService.GetForAssessmentAsync(assessmentId);
            return ToActionResult(result);
        }

        [HttpGet("enrollments/{enrollmentId}/final-reference")]
        public async Task<IActionResult> GetFinalReference(int enrollmentId)
        {
            var result = await _gradingService.GetFinalReferenceAsync(enrollmentId);
            return ToActionResult(result);
        }

        [HttpPost("enrollments/{enrollmentId}/section-grade")]
        public async Task<IActionResult> SubmitLetterGrade(int enrollmentId, SectionGradeUpsertDto dto)
        {
            var result = await _gradingService.SubmitLetterGradeAsync(enrollmentId, dto);
            return ToActionResult(result);
        }

        private IActionResult ToActionResult<T>(ServiceResult<T> result)
        {
            if (result.Success)
                return Ok(result.Data);

            return this.ToActionResult(result);
        }
    }
}