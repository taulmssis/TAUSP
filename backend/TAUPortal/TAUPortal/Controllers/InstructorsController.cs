using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos;
using TAUPortal.Dtos.Instructor;
using TAUPortal.Dtos.Section;
using TAUPortal.Dtos.Student;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;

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

        //GET: api/instructors
        [Authorize(Roles = "Admin, Instructor, DepartmentHead")]
        [HttpGet]
        public async Task<IActionResult> GetInstructors()
        {
            var instructors = await _instructorService.GetInstructorsAsync();

            return Ok(instructors);
        }

        //GET: api/instructors/{id}
        [Authorize(Roles = "Admin, Instructor, DepartmentHead")]
        [HttpGet("{id}")]
        public async Task<IActionResult> GetInstructorById(int id)
        {
            var instructor = await _instructorService.GetInstructorByIdAsync(id);

            if (instructor == null)
                return NotFound("Instructor not found.");

            return Ok(instructor);
        }

        //GET: api/instructors/me
        [Authorize(Roles = "Instructor, DepartmentHead")]
        [HttpGet("me")]
        public async Task<ActionResult<InstructorDetailsDto>> GetMyInstructorInfo()
        {
            var personIdClaim = User.FindFirst("PersonID")?.Value;

            if (personIdClaim == null || !int.TryParse(personIdClaim, out var personId))
                return Unauthorized();

            var instructor = await _instructorService.GetInstructorByPersonIdAsync(personId);

            if (instructor == null)
                return NotFound();

            return Ok(instructor);
        }

        //GET: api/instructors/me/sections
        [Authorize(Roles = "Instructor")]
        [HttpGet("me/sections")]
        public async Task<ActionResult<List<SectionDetailsDto>>> GetMySections()
        {
            var personIdClaim = User.FindFirst("PersonID")?.Value;

            Console.WriteLine($"JWT PersonID: {personIdClaim}");

            if (personIdClaim == null || !int.TryParse(personIdClaim, out var personId))
                return Unauthorized();

            var instructor = await _instructorService.GetInstructorByPersonIdAsync(personId);

            Console.WriteLine($"Instructor ID: {instructor?.InstructorId}");
            Console.WriteLine($"Instructor Person ID: {personId}");

            if (instructor == null)
                return NotFound();

            var services = await _instructorService.GetMySectionsAsync(instructor.InstructorId);

            return Ok(services);

        }

        //GET: me/sections/{sectionId}/students
        [Authorize(Roles = "Instructor")]
        [HttpGet("me/sections/{sectionId}/students")]
        public async Task<ActionResult<List<StudentDetailsDto>>> GetMySectionStudents(int sectionId)
        {
            var personIdClaim = User.FindFirst("PersonID")?.Value;

            if (personIdClaim == null || !int.TryParse(personIdClaim, out var personId))
                return Unauthorized();

            var instructor = await _instructorService.GetInstructorByPersonIdAsync(personId);

            if (instructor == null)
                return NotFound();

            var result = await _instructorService
                .GetMySectionStudentsAsync(instructor.InstructorId, sectionId);

            if (!result.Success)
                return Unauthorized(result.ErrorMessage);

            return Ok(result);
        }

        // POST: api/instructors/create-instructor
        [Authorize(Roles = "Admin")]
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

        //PUT: api/instructors/{id}/update 
        //[Authorize(Roles = "Admin")] 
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
        [Authorize(Roles = "Admin")]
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