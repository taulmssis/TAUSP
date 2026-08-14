using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos;
using TAUPortal.Dtos.Instructor;
using TAUPortal.Interfaces;

namespace TAUPortal.Controllers
{
    [Route("api/instructors")]
    [ApiController]
    public class InstructorController : ControllerBase
    {
        private readonly IInstructorService _instructorService;

        public InstructorController(IInstructorService instructorService)
        {
            _instructorService = instructorService;
        }

        // GET: api/instructors
        [HttpGet]
        public async Task<IActionResult> GetInstructors()
        {
            var instructors = await _instructorService.GetInstructorsAsync();

            return Ok(instructors);
        }

        // GET: api/instructors/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> GetInstructorById(int id)
        {
            var instructor = await _instructorService.GetInstructorByIdAsync(id);

            if (instructor == null)
                return NotFound("Instructor not found.");

            return Ok(instructor);
        }

        // POST: api/instructors/create-instructor
        [HttpPost("create-instructor")]
        public async Task<IActionResult> CreateInstructor(InstructorCreateDto request)
        {
            var instructor = await _instructorService.CreateInstructorAsync(request);

            if (instructor == null)
                return NotFound("Person or Department not found.");

            return CreatedAtAction(
                nameof(GetInstructorById),
                new { id = instructor.InstructorId },
                instructor
            );
        }

        // PUT: api/instructors/{id}/update
        [HttpPut("{id}/update")]
        public async Task<IActionResult> UpdateInstructor(
            int id,
            InstructorUpdateDto request)
        {
            var instructor = await _instructorService.UpdateInstructorAsync(id, request);

            if (instructor == null)
                return NotFound("Instructor or Department not found.");

            return Ok(instructor);
        }

        // DELETE: api/instructors/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteInstructor(int id)
        {
            var result = await _instructorService.DeleteInstructorAsync(id);

            if (!result.Success)
                return NotFound(result.ErrorMessage);

            return Ok(result.Data);
        }
    }
}