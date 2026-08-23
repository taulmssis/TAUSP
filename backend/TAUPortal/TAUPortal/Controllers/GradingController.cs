using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Grading;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;

namespace TAUPortal.Controllers
{
    [ApiController]
    [Route("api")]
    [Authorize(Roles = "Instructor, DepartmentHead, Admin")]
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
        public async Task<IActionResult> UpsertResult(
            int assessmentId,
            AssessmentResultUpsertDto dto,
            CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _resultService.UpsertAsync(assessmentId, dto, caller, cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpGet("assessments/{assessmentId}/results")]
        public async Task<IActionResult> GetResults(
            int assessmentId,
            CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _resultService.GetForAssessmentAsync(assessmentId, caller, cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpGet("enrollments/{enrollmentId}/final-reference")]
        public async Task<IActionResult> GetFinalReference(
            int enrollmentId,
            CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _gradingService.GetFinalReferenceAsync(enrollmentId, caller, cancellationToken);
            return this.ToActionResult(result);
        }

        [HttpPost("enrollments/{enrollmentId}/section-grade")]
        public async Task<IActionResult> SubmitLetterGrade(
            int enrollmentId,
            SectionGradeUpsertDto dto,
            CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _gradingService.SubmitLetterGradeAsync(enrollmentId, dto, caller, cancellationToken);
            return this.ToActionResult(result);
        }
    }
}
