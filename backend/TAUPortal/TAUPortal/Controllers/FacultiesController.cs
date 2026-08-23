using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Faculty;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;

namespace TAUPortal.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class FacultiesController : ControllerBase
    {
        private readonly IFacultyService _facultyService;
        public FacultiesController(IFacultyService facultyService) => _facultyService = facultyService;

        // GET: api/Faculties
        [Authorize]
        [HttpGet]
        public async Task<IActionResult> GetFaculties(CancellationToken cancellationToken)
            => Ok(await _facultyService.GetFacultiesAsync(cancellationToken));

        // GET: api/Faculties/id
        [Authorize]
        [HttpGet("{id}")]
        public async Task<IActionResult> GetFaculty(int id, CancellationToken cancellationToken)
        {
            var result = await _facultyService.GetFacultyByIdAsync(id, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // POST: api/Faculties
        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<IActionResult> CreateFaculty(FacultyCreateDto request, CancellationToken cancellationToken)
        {
            var result = await _facultyService.CreateFacultyAsync(request, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return CreatedAtAction(nameof(GetFaculty), new { id = result.Data!.FacultyId }, result.Data);
        }

        // PUT: api/Faculties/1/
        [Authorize(Roles = "Admin")]
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateFaculty(int id, FacultyUpdateDto request, CancellationToken cancellationToken)
        {
            var result = await _facultyService.UpdateFacultyAsync(id, request, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // DELETE: api/Faculties/1
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteFaculty(int id, CancellationToken cancellationToken)
        {
            var result = await _facultyService.DeleteFacultyAsync(id, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }
    }
}
