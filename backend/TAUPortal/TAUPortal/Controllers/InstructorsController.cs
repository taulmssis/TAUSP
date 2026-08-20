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

        // GET: api/instructors
        //[Authorize(Roles = "Admin, Instructor, DepartmentHead")]
        [HttpGet]
        public async Task<IActionResult> GetInstructors(CancellationToken cancellationToken)
        {
            var result = await _instructorService.GetInstructorsAsync(cancellationToken);

            return Ok(result.Data);
        }

        // GET: api/instructors/{id}
        //[Authorize(Roles = "Admin, Instructor, DepartmentHead")]
        [HttpGet("{id}")]
        public async Task<IActionResult> GetInstructorById(int id, CancellationToken cancellationToken)
        {
            var result = await _instructorService.GetInstructorByIdAsync(id, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // GET: api/instructors/me
        //[Authorize(Roles = "Instructor, DepartmentHead")]
        [HttpGet("me")]
        public async Task<IActionResult> GetMyInstructorInfo(CancellationToken cancellationToken)
        {
            var personIdClaim = User.FindFirst("PersonID")?.Value;

            if (personIdClaim == null || !int.TryParse(personIdClaim, out var personId))
                return Unauthorized();

            var result = await _instructorService.GetInstructorByPersonIdAsync(personId, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // GET: api/instructors/me/sections
        //[Authorize(Roles = "Instructor")]
        [HttpGet("me/sections")]
        public async Task<IActionResult> GetMySections(CancellationToken cancellationToken)
        {
            var personIdClaim = User.FindFirst("PersonID")?.Value;

            if (personIdClaim == null || !int.TryParse(personIdClaim, out var personId))
                return Unauthorized();

            var instructorResult = await _instructorService.GetInstructorByPersonIdAsync(personId, cancellationToken);

            if (!instructorResult.Success)
                return this.ToActionResult(instructorResult);

            var result = await _instructorService.GetMySectionsAsync(
                instructorResult.Data!.InstructorId,
                cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // GET: api/instructors/me/sections/{sectionId}/students
        //[Authorize(Roles = "Instructor")]
        [HttpGet("me/sections/{sectionId}/students")]
        public async Task<IActionResult> GetMySectionStudents(
            int sectionId,
            CancellationToken cancellationToken)
        {
            var personIdClaim = User.FindFirst("PersonID")?.Value;

            if (personIdClaim == null || !int.TryParse(personIdClaim, out var personId))
                return Unauthorized();

            var instructorResult = await _instructorService.GetInstructorByPersonIdAsync(personId, cancellationToken);

            if (!instructorResult.Success)
                return this.ToActionResult(instructorResult);

            var result = await _instructorService.GetMySectionStudentsAsync(
                instructorResult.Data!.InstructorId,
                sectionId,
                cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // POST: api/instructors/create
        //[Authorize(Roles = "Admin")]
        [HttpPost("create")]
        public async Task<IActionResult> CreateInstructor(
            InstructorCreateDto request,
            CancellationToken cancellationToken)
        {
            var result = await _instructorService.CreateInstructorAsync(request, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return CreatedAtAction(
                nameof(GetInstructorById),
                new { id = result.Data!.InstructorId },
                result.Data
            );
        }

        // PUT: api/instructors/{id}/update
        //[Authorize(Roles = "Admin")]
        [HttpPut("{id}/update")]
        public async Task<IActionResult> UpdateInstructor(
            int id,
            InstructorUpdateDto request,
            CancellationToken cancellationToken)
        {
            var result = await _instructorService.UpdateInstructorAsync(id, request, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // DELETE: api/instructors/{id}
        //[Authorize(Roles = "Admin")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteInstructor(int id, CancellationToken cancellationToken)
        {
            var result = await _instructorService.DeleteInstructorAsync(id, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }
    }
}