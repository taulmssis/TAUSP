using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Faculty;
using TAUPortal.Interfaces;

namespace TAUPortal.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class FacultiesController : ControllerBase
    {
        private readonly IFacultyService _facultyService;

        public FacultiesController(IFacultyService facultyService)
        {
            _facultyService = facultyService;
        }

        // GET: api/Faculties
        [HttpGet]
        public async Task<ActionResult<List<FacultyDetailsDto>>> GetFaculties()
        {
            var faculties = await _facultyService.GetFacultiesAsync();

            return Ok(faculties);
        }

        // GET: api/Faculties/id
        [HttpGet("{id}")]
        public async Task<ActionResult<FacultyDetailsDto>> GetFaculty(int id)
        {
            var faculty = await _facultyService.GetFacultyByIdAsync(id);

            if (faculty == null)
                return NotFound("Faculty not found.");

            return Ok(faculty);
        }

        // POST: api/Faculties/create-faculty
        [HttpPost("create-faculty")]
        public async Task<ActionResult<FacultyDetailsDto>> CreateFaculty(
            FacultyCreateDto request)
        {
            var faculty = await _facultyService.CreateFacultyAsync(request);

            if (faculty == null)
                return BadRequest();

            return CreatedAtAction(
                nameof(GetFaculty),
                new { id = faculty.FacultyId },
                faculty
            );
        }

        // PUT: api/Faculties/1/update
        [HttpPut("{id}/update")]
        public async Task<ActionResult<FacultyDetailsDto>> UpdateFaculty(
            int id,
            FacultyUpdateDto request)
        {
            var faculty = await _facultyService.UpdateFacultyByIdAsync(
                id,
                request
            );

            if (faculty == null)
                return NotFound("Faculty not found.");

            return Ok(faculty);
        }

        // DELETE: api/Faculties/1
        [HttpDelete("{id}")]
        public async Task<ActionResult<FacultyDetailsDto>> DeleteFaculty(int id)
        {
            var result = await _facultyService.DeleteFacultyAsync(id);

            if (!result.Success)
                return NotFound(result.ErrorMessage);

            return Ok(result.Data);
        }
    }
}