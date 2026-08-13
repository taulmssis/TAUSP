using Microsoft.AspNetCore.Mvc;
using TAUPortal.Interfaces;

namespace TAUPortal.Controllers {

    [ApiController]
    [Route("[controller]")]
    public class StudentsController : ControllerBase
    {
        private readonly IStudentService _studentService;

        public StudentsController(IStudentService studentService)
        {
            _studentService = studentService;
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetStudent(int id)
        {
            var student = await _studentService.GetStudentDetailsAsync(id);

            if (student is null) return NotFound();

            return Ok(student);
        }
    }
}