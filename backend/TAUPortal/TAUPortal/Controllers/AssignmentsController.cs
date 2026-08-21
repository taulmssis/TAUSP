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
        [HttpGet]
        public async Task<IActionResult> GetAssignments(CancellationToken cancellationToken)
            => Ok(await _assignmentService.GetAssignmentsAsync(cancellationToken));

        // GET: api/assignments/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> GetAssignmentById(int id, CancellationToken cancellationToken)
        {
            var result = await _assignmentService.GetAssignmentByIdAsync(id, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // POST: api/assignments
        [HttpPost]
        public async Task<IActionResult> CreateAssignment(AssignmentCreateDto request, CancellationToken cancellationToken)
        {
            var result = await _assignmentService.CreateAssignmentAsync(request, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return CreatedAtAction(nameof(GetAssignmentById), new { id = result.Data!.AssignmentId }, result.Data);
        }

        // PUT: api/assignments/{id}
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateAssignment(int id, AssignmentUpdateDto request, CancellationToken cancellationToken)
        {
            var result = await _assignmentService.UpdateAssignmentAsync(id, request, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // DELETE: api/assignments/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteAssignment(int id, CancellationToken cancellationToken)
        {
            var result = await _assignmentService.DeleteAssignmentAsync(id, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }
    }
}
