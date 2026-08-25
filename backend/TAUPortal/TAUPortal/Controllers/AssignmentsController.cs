using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Assignment;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;

namespace TAUPortal.Controllers
{
    [Route("api/assignments")]
    [ApiController]
    public class AssignmentsController : ControllerBase
    {
        private readonly IAssignmentService _assignmentService;
        public AssignmentsController(IAssignmentService assignmentService) => _assignmentService = assignmentService;

        // GET: api/assignments
        [Authorize(Roles = "Admin")]
        [HttpGet]
        public async Task<IActionResult> GetAssignments(CancellationToken cancellationToken)
            => Ok(await _assignmentService.GetAssignmentsAsync(cancellationToken));

        // GET: api/assignments/{id}
        [Authorize(Roles = "Student, Instructor, DepartmentHead, Admin")]
        [HttpGet("{id}")]
        public async Task<IActionResult> GetAssignmentById(int id, CancellationToken cancellationToken)
        {
            var result = await _assignmentService.GetAssignmentByIdAsync(id, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // POST: api/assignments
        [Authorize(Roles = "Instructor, DepartmentHead, Admin")]
        [HttpPost]
        public async Task<IActionResult> CreateAssignment(AssignmentCreateDto request, CancellationToken cancellationToken)
        {
            var result = await _assignmentService.CreateAssignmentAsync(request, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return CreatedAtAction(nameof(GetAssignmentById), new { id = result.Data!.AssignmentId }, result.Data);
        }

        // PUT: api/assignments/{id}
        [Authorize(Roles = "Instructor, DepartmentHead, Admin")]
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateAssignment(int id, AssignmentUpdateDto request, CancellationToken cancellationToken)
        {
            var result = await _assignmentService.UpdateAssignmentAsync(id, request, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // DELETE: api/assignments/{id}
        [Authorize(Roles = "Instructor, DepartmentHead, Admin")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteAssignment(int id, CancellationToken cancellationToken)
        {
            var result = await _assignmentService.DeleteAssignmentAsync(id, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // POST: api/assignments/{id}/materials
        [Authorize(Roles = "Instructor, DepartmentHead, Admin")]
        [HttpPost("{id}/materials")]
        public async Task<IActionResult> UploadMaterial(int id, [FromForm] AssignmentMaterialUploadDto request, CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _assignmentService.UploadMaterialAsync(id, request, caller, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return CreatedAtAction(nameof(GetAssignmentById), new { id }, result.Data);
        }

        // DELETE: api/assignments/{id}/materials/{materialId}
        [Authorize(Roles = "Instructor, DepartmentHead, Admin")]
        [HttpDelete("{id}/materials/{materialId}")]
        public async Task<IActionResult> DeleteMaterial(int id, int materialId, CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _assignmentService.DeleteMaterialAsync(id, materialId, caller, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }
    }
}
