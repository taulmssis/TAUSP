using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Section;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;

namespace TAUPortal.Controllers
{
    [Route("api/sections")]
    [ApiController]
    public class SectionController : ControllerBase
    {
        private readonly ISectionService _sectionService;
        public SectionController(ISectionService sectionService) => _sectionService = sectionService;

        // GET: api/Sections
        [Authorize(Roles = "Admin")]
        [HttpGet]
        public async Task<IActionResult> GetSections(CancellationToken cancellationToken)
            => Ok(await _sectionService.GetSectionsAsync(cancellationToken));

        // GET: api/Sections/by-course/{courseId}
        [Authorize]
        [HttpGet("by-course/{courseId}")]
        public async Task<IActionResult> GetByCourse(int courseId, CancellationToken cancellationToken)
            => Ok(await _sectionService.GetSectionsByCourseAsync(courseId, cancellationToken));

        // GET: api/Sections/{id}
        [Authorize]
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id, CancellationToken cancellationToken)
        {
            var result = await _sectionService.GetSectionByIdAsync(id, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // POST: api/Sections
        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<IActionResult> Create(SectionCreateDto request, CancellationToken cancellationToken)
        {
            var result = await _sectionService.CreateSectionAsync(request, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return CreatedAtAction(nameof(GetById), new { id = result.Data!.ID }, result.Data);
        }

        // PUT: api/Sections/{id}
        [Authorize(Roles = "Admin")]
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, SectionUpdateDto request, CancellationToken cancellationToken)
        {
            var result = await _sectionService.UpdateSectionAsync(id, request, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // POST: api/Sections/{id}/staff
        // DepartmentHead is scoped inside SectionService.AddStaffAsync to sections whose
        // course belongs to the department they head (see AccessGuard.IsDepartmentHeadAsync).
        [Authorize(Roles = "Admin, DepartmentHead")]
        [HttpPost("{id}/staff")]
        public async Task<IActionResult> AddStaff(int id, SectionAddStaffDto request, CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _sectionService.AddStaffAsync(id, request, caller, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // DELETE: api/Sections/{id}/staff/{personId}
        [Authorize(Roles = "Admin, DepartmentHead")]
        [HttpDelete("{id}/staff/{personId}")]
        public async Task<IActionResult> RemoveStaff(int id, int personId, CancellationToken cancellationToken)
        {
            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _sectionService.RemoveStaffAsync(id, personId, caller, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // DELETE: api/Sections/{id}
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
        {
            var result = await _sectionService.DeleteSectionAsync(id, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }
    }
}
