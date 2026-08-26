using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.CourseMaterial;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;

namespace TAUPortal.Controllers
{
    [ApiController]
    [Route("api")]
    public class CourseMaterialsController : ControllerBase
    {
        private readonly ICourseMaterialService _courseMaterialService;
        public CourseMaterialsController(ICourseMaterialService courseMaterialService) => _courseMaterialService = courseMaterialService;

        // GET: api/sections/{sectionId}/materials
        [Authorize(Roles = "Student, Instructor, DepartmentHead, Admin")]
        [HttpGet("sections/{sectionId}/materials")]
        public async Task<IActionResult> GetBySection(int sectionId, CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _courseMaterialService.GetBySectionIdAsync(sectionId, caller, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // POST: api/sections/{sectionId}/materials
        [Authorize(Roles = "Instructor, DepartmentHead, Admin")]
        [HttpPost("sections/{sectionId}/materials")]
        public async Task<IActionResult> Create(int sectionId, CourseMaterialCreateDto request, CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _courseMaterialService.CreateAsync(sectionId, request, caller, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return CreatedAtAction(nameof(GetBySection), new { sectionId }, result.Data);
        }

        // DELETE: api/materials/{materialId}
        [Authorize(Roles = "Instructor, DepartmentHead, Admin")]
        [HttpDelete("materials/{materialId}")]
        public async Task<IActionResult> Delete(int materialId, CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _courseMaterialService.DeleteAsync(materialId, caller, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }
    }
}
