using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Section;
using TAUPortal.Interfaces;

namespace TAUPortal.Controllers
{
    [Route("api/sections")]
    [ApiController]
    public class SectionController : ControllerBase
    {
        private readonly ISectionService _sectionService;
        public SectionController(ISectionService sectionService) => _sectionService = sectionService;

        // GET: api/Sections
        [HttpGet]
        public async Task<IActionResult> GetSections() => Ok(await _sectionService.GetSectionsAsync());

        // GET: api/Sections/by-course/{courseId}
        [HttpGet("by-course/{courseId}")]
        public async Task<IActionResult> GetByCourse(int courseId)
            => Ok(await _sectionService.GetSectionsByCourseAsync(courseId));

        // GET: api/Sections/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var section = await _sectionService.GetSectionByIdAsync(id);
            return section == null ? NotFound("Section not found.") : Ok(section);
        }
        // POST: api/Sections/create-section
        [HttpPost("create-section")]
        public async Task<IActionResult> Create(SectionCreateDto request)
        {
            try
            {
                var section = await _sectionService.CreateSectionAsync(request);
                if (section == null) return NotFound("Course or Semester not found.");
                return CreatedAtAction(nameof(GetById), new { id = section.ID }, section);
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(ex.Message);
            }
        }
        // PUT: api/Sections/{id}/update
        [HttpPut("{id}/update")]
        public async Task<IActionResult> Update(int id, SectionUpdateDto request)
        {
            var result = await _sectionService.UpdateSectionAsync(id, request);
            return !result.Success ? Conflict(result.ErrorMessage) : Ok(result.Data);
        }

        // POST: api/Sections/{id}/staff
        [HttpPost("{id}/staff")]
        public async Task<IActionResult> AddStaff(int id, SectionAddStaffDto request)
        {
            var result = await _sectionService.AddStaffAsync(id, request);
            return !result.Success ? Conflict(result.ErrorMessage) : Ok(result.Data);
        }

        // DELETE: api/Sections/{id}/staff/{personId}
        [HttpDelete("{id}/staff/{personId}")]
        public async Task<IActionResult> RemoveStaff(int id, int personId)
        {
            var result = await _sectionService.RemoveStaffAsync(id, personId);
            return !result.Success ? Conflict(result.ErrorMessage) : Ok(result.Data);
        }

        // DeELETE: api/Sections/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var result = await _sectionService.DeleteSectionAsync(id);
            return !result.Success ? NotFound(result.ErrorMessage) : Ok(result.Data);
        }
    }
}