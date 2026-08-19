using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Assignment;
using TAUPortal.Interfaces;

namespace TAUPortal.Controllers
{
    [Route("api/assignments")]
    [ApiController]
    public class AssignmentsController : ControllerBase
    {
        private readonly IAssignmentService _assignmentService;

        public AssignmentsController(IAssignmentService assignmentService)
        {
            _assignmentService = assignmentService;
        }

        // GET: api/assignments
        [HttpGet]
        public async Task<ActionResult<List<AssignmentDetailsDto>>> GetAssignments()
        {
            return Ok(await _assignmentService.GetAssignmentsAsync());
        }

        // GET: api/assignments/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<AssignmentDetailsDto>> GetAssignmentById(int id)
        {
            var assignment =
                await _assignmentService.GetAssignmentByIdAsync(id);

            if (assignment == null)
                return NotFound(new { message = "Assignment not found." });

            return Ok(assignment);
        }

        // POST: api/assignments/create-assignment
        [HttpPost("create-assignment")]
        public async Task<ActionResult<AssignmentDetailsDto>> CreateAssignment(
            AssignmentCreateDto request)
        {
            var assignment =
                await _assignmentService.CreateAssignmentAsync(request);

            if (assignment == null)
            {
                return BadRequest(new
                {
                    message = "Invalid Assessment ID or an Assignment already exists for this Assessment."
                });
            }

            return CreatedAtAction(
                nameof(GetAssignmentById),
                new { id = assignment.AssignmentId },
                assignment);
        }

        // PUT: api/assignments/{id}/update
        [HttpPut("{id}/update")]
        public async Task<ActionResult<AssignmentDetailsDto>> UpdateAssignment(
            int id,
            AssignmentUpdateDto request)
        {
            var assignment =
                await _assignmentService.UpdateAssignmentAsync(id, request);

            if (assignment == null)
                return NotFound(new { message = "Assignment not found." });

            return Ok(assignment);
        }

        // DELETE: api/assignments/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteAssignment(int id)
        {
            var result =
                await _assignmentService.DeleteAssignmentAsync(id);

            if (!result.Success)
                return NotFound(new { message = result.ErrorMessage });

            return Ok(result.Data);
        }
    }
}