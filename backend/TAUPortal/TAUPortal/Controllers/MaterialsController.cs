using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Material;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;

namespace TAUPortal.Controllers
{
    // Course-level materials, scoped to a Section. Kept separate from AssignmentsController's
    // per-assignment materials endpoints, which cover a different entity (AssignmentMaterial).
    [ApiController]
    [Route("api")]
    public class MaterialsController : ControllerBase
    {
        private readonly IMaterialService _materialService;
        public MaterialsController(IMaterialService materialService) => _materialService = materialService;

        // GET: api/sections/{sectionId}/materials
        [Authorize(Roles = "Student, Instructor, DepartmentHead, Admin")]
        [HttpGet("sections/{sectionId}/materials")]
        public async Task<IActionResult> GetForSection(int sectionId, CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _materialService.GetForSectionAsync(sectionId, caller, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // POST: api/sections/{sectionId}/materials
        [Authorize(Roles = "Instructor, DepartmentHead, Admin")]
        [HttpPost("sections/{sectionId}/materials")]
        public async Task<IActionResult> Add(int sectionId, CourseMaterialCreateDto request, CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _materialService.AddAsync(sectionId, request, caller, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return CreatedAtAction(nameof(GetForSection), new { sectionId }, result.Data);
        }

        // DELETE: api/materials/{materialId}
        [Authorize(Roles = "Instructor, DepartmentHead, Admin")]
        [HttpDelete("materials/{materialId}")]
        public async Task<IActionResult> Delete(int materialId, CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _materialService.DeleteAsync(materialId, caller, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }
    }
}
