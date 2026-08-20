using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Student;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;

namespace TAUPortal.Controllers
{
    [Route("api/students")]
    [ApiController]
    public class StudentsController : ControllerBase
    {
        private readonly IStudentService _studentService;

        public StudentsController(IStudentService studentService)
        {
            _studentService = studentService;
        }

        // GET: api/students
        //[Authorize(Roles = "Instructor, DepartmentHead, Admin")]
        [HttpGet]
        public async Task<IActionResult> GetStudents(CancellationToken cancellationToken)
        {
            var result = await _studentService.GetStudentsAsync(cancellationToken);

            return Ok(result.Data);
        }

        // GET: api/students/{id}
        //[Authorize(Roles = "DepartmentHead, Admin")]
        [HttpGet("{id}")]
        public async Task<IActionResult> GetStudentById(int id, CancellationToken cancellationToken)
        {
            var result = await _studentService.GetStudentByIdAsync(id, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // GET: api/students/me
        //[Authorize(Roles = "Student")]
        [HttpGet("me")]
        public async Task<IActionResult> GetMyStudentInfo(CancellationToken cancellationToken)
        {
            var personIdClaim = User.FindFirst("PersonID")?.Value;

            if (personIdClaim == null || !int.TryParse(personIdClaim, out var personId))
                return Unauthorized();

            var result = await _studentService.GetStudentByPersonIdAsync(personId, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // POST: api/students/create
        //[Authorize(Roles = "Admin")]
        [HttpPost("create")]
        public async Task<IActionResult> CreateStudent(StudentCreateDto request, CancellationToken cancellationToken)
        {
            var result = await _studentService.CreateStudentAsync(request, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return CreatedAtAction(
                nameof(GetStudentById),
                new { id = result.Data!.StudentId },
                result.Data);
        }

        // PUT: api/students/{id}/update
        //[Authorize(Roles = "Admin")]
        [HttpPut("{id}/update")]
        public async Task<IActionResult> UpdateStudent(
            int id,
            StudentUpdateDto request,
            CancellationToken cancellationToken)
        {
            var result = await _studentService.UpdateStudentByIdAsync(id, request, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // DELETE: api/students/{id}/delete
        //[Authorize(Roles = "Admin")]
        [HttpDelete("{id}/delete")]
        public async Task<IActionResult> DeleteStudent(int id, CancellationToken cancellationToken)
        {
            var result = await _studentService.DeleteStudentAsync(id, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }
    }
}