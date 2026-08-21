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
        [Authorize(Roles = "Admin")]
        [HttpGet]
        public async Task<IActionResult> GetInstructors(CancellationToken cancellationToken)
        {
            var result = await _instructorService.GetInstructorsAsync(cancellationToken);

            return Ok(result.Data);
        }

        // GET: api/instructors/{id}
        [Authorize(Roles = "Admin")]
        [HttpGet("{id}")]
        public async Task<IActionResult> GetInstructorById(int id, CancellationToken cancellationToken)
        {
            var result = await _instructorService.GetInstructorByIdAsync(id, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        //GET: api/instructors/me
        [Authorize(Roles = "Instructor, DepartmentHead")]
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
        [Authorize(Roles = "Instructor, DepartmentHead")]
        [HttpGet("me/sections")]
        public async Task<IActionResult> GetMySections(CancellationToken cancellationToken)
        {
            var personIdClaim = User.FindFirst("PersonID")?.Value;

            if (personIdClaim == null || !int.TryParse(personIdClaim, out var personId))
                return Unauthorized();

            var result = await _instructorService.GetMySectionsAsync(personId, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // GET: api/instructors/me/sections/{sectionId}/students
        [Authorize(Roles = "Instructor, DepartmentHead")]
        [HttpGet("me/sections/{sectionId}/students")]
        public async Task<IActionResult> GetMySectionStudents(
            int sectionId,
            CancellationToken cancellationToken)
        {
            var personIdClaim = User.FindFirst("PersonID")?.Value;

            if (personIdClaim == null || !int.TryParse(personIdClaim, out var personId))
                return Unauthorized();

            var result = await _instructorService.GetMySectionStudentsAsync(personId, sectionId, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        //GET: /api/instructors/me/managed-department/courses
        [Authorize(Roles = "DepartmentHead")]
        [HttpGet("me/managed-department/courses")]
        public async Task<IActionResult> GetMyManagedDepartmentCourses(CancellationToken cancellationToken)
        {
            var personIdClaim = User.FindFirst("PersonID")?.Value;

            if (personIdClaim == null || !int.TryParse(personIdClaim, out var personId))
                return Unauthorized();

            var result = await _instructorService.GetMyManagedDepartmentCoursesAsync(personId, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);
            return Ok(result.Data);
        }


        //GET: /api/instructors/me/managed-department/sections
        [Authorize(Roles = "DepartmentHead")]
        [HttpGet("me/managed-department/sections")]
        public async Task<IActionResult> GetMyManagedDepartmentSections(CancellationToken cancellationToken)
        {
            var personIdClaim = User.FindFirst("PersonID")?.Value;

            if (personIdClaim == null || !int.TryParse(personIdClaim, out var personId))
                return Unauthorized();

            var result = await _instructorService.GetMyManagedDepartmentSectionsAsync(personId, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        //GET: /api/instructors/me/managed-department/instructors
        [Authorize(Roles = "DepartmentHead")]
        [HttpGet("me/managed-department/instructors")]
        public async Task<IActionResult> GetMyManagedDepartmentInstructors(CancellationToken cancellationToken)
        {
            var personIdClaim = User.FindFirst("PersonID")?.Value;

            if (personIdClaim == null || !int.TryParse(personIdClaim, out var personId))
                return Unauthorized();


            var result = await _instructorService.GetMyManagedDepartmentInstructorsAsync(personId, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        //GET: /api/instructors/me/managed-department/students
        [Authorize(Roles = "DepartmentHead")]
        [HttpGet("me/managed-department/students")]
        public async Task<IActionResult> GetMyManagedDepartmentStudents(CancellationToken cancellationToken)
        {
            var personIdClaim = User.FindFirst("PersonID")?.Value;

            if (personIdClaim == null || !int.TryParse(personIdClaim, out var personId))
                return Unauthorized();

            var result = await _instructorService.GetMyManagedDepartmentStudentsAsync(personId, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // POST: api/instructors/create
        [Authorize(Roles = "Admin")]
        [HttpPost]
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
        [Authorize(Roles = "Admin")]
        [HttpPut("{id}")]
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
        [Authorize(Roles = "Admin")]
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