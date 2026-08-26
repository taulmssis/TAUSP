using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;

namespace TAUPortal.Controllers
{
    [ApiController]
    [Route("api/students/{studentId}/transcript")]
    public class TranscriptController : ControllerBase
    {
        private readonly ITranscriptService _transcriptService;
        public TranscriptController(ITranscriptService transcriptService) => _transcriptService = transcriptService;

        [Authorize(Roles = "Student, Instructor, DepartmentHead, Admin")]
        [HttpGet]
        public async Task<IActionResult> Get(int studentId, CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _transcriptService.GetTranscriptAsync(studentId, caller, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }
    }
}
