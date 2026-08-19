using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Semester;
using TAUPortal.Interfaces;

namespace TAUPortal.Controllers
{
    [Route("api/semesters")]
    [ApiController]
    public class SemesterController : ControllerBase
    {
        private readonly ISemesterService _semesterService;
        public SemesterController(ISemesterService semesterService) => _semesterService = semesterService;

        // GET: api/semesters
        [HttpGet]
        public async Task<IActionResult> GetSemesters() => Ok(await _semesterService.GetSemestersAsync());

        // GET: api/semesters/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var semester = await _semesterService.GetSemesterByIdAsync(id);
            return semester == null ? NotFound("Semester not found.") : Ok(semester);
        }

        // POST: api/semesters
        [HttpPost]
        public async Task<IActionResult> Create(SemesterCreateDto request)
        {
            try
            {
                var semester = await _semesterService.CreateSemesterAsync(request);
                return CreatedAtAction(nameof(GetById), new { id = semester.ID }, semester);
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(ex.Message);
            }
        }

        // PUT: api/semesters/{id}
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, SemesterUpdateDto request)
        {
            var result = await _semesterService.UpdateSemesterAsync(id, request);
            return !result.Success ? NotFound(result.ErrorMessage) : Ok(result.Data);
        }

        // DELETE: api/semesters/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var result = await _semesterService.DeleteSemesterAsync(id);
            return !result.Success ? NotFound(result.ErrorMessage) : Ok(result.Data);
        }
    }
}