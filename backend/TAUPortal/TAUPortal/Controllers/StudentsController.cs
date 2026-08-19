using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Student;
using TAUPortal.Interfaces;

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
      //  [Authorize(Roles = "Instructor, DepartmentHead, Admin")]
        [HttpGet]
        public async Task<ActionResult<List<StudentDetailsDto>>> GetStudents()
        {
            return Ok(await _studentService.GetStudentsAsync());
        }

        // GET: api/students/{id}
      //  [Authorize(Roles = "Instructor, DepartmentHead, Admin")] //enrollment falan hazr olandan sonra instructorlar anca oz telebelerini department headlar da oz departmentindekileri gore bilecek (mence)
        [HttpGet("{id}")]
        public async Task<ActionResult<StudentDetailsDto>> GetStudentById(int id)
        {
            var student = await _studentService.GetStudentByIdAsync(id);

            if (student == null)
                return NotFound(new { message = "Student not found." });

            return Ok(student);
        }

        // GET: api/students/me/courses/
     //   [Authorize(Roles = "Student")]
        [HttpGet("me")]
        public async Task<ActionResult<StudentDetailsDto>> GetMyStudentInfo()
        {
            var personIdClaim = User.FindFirst("PersonID")?.Value;

            if (personIdClaim == null || !int.TryParse(personIdClaim, out var personId))
                return Unauthorized();

            var student = await _studentService.GetStudentByPersonIdAsync(personId);

            if (student == null)
                return NotFound();

            return Ok(student);
        }

        // POST: api/students/create-student
     ///   [Authorize(Roles = "Admin")]
        [HttpPost("create-student")]
        public async Task<ActionResult<StudentDetailsDto>> CreateStudent(StudentCreateDto request)
        {
            var student = await _studentService.CreateStudentAsync(request);

            if (student == null)
                return BadRequest(new { message = "Invalid Person or Department ID" });

            return CreatedAtAction(
                nameof(GetStudentById),
                new { id = student.StudentId },
                student);
        }

        // PUT: api/students/{id}/update
      //  [Authorize(Roles = "Admin")]
        [HttpPut("{id}/update")]
        public async Task<ActionResult<StudentDetailsDto>> UpdateStudent(int id, StudentUpdateDto request)
        {
            var student = await _studentService.UpdateStudentByIdAsync(id, request);

            if (student == null)
                return NotFound(new { message = "Student not found" });

            return Ok(student);
        }

        // DELETE: api/students/{id}/delete
    //    [Authorize(Roles = "Admin")]
        [HttpDelete("{id}/delete")]
        public async Task<IActionResult> DeleteStudent(int id)
        {
            var result = await _studentService.DeleteStudentAsync(id);

            if (!result.Success)
                return NotFound(new { message = result.ErrorMessage });

            return Ok(result.Data);
        }
    }
}