using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.University;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;

namespace TAUPortal.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class UniversitiesController : ControllerBase
    {
        private readonly IUniversityService _universityService;
        public UniversitiesController(IUniversityService universityService) => _universityService = universityService;

        // GET: api/universities
        [Authorize]
        [HttpGet]
        public async Task<IActionResult> GetUniversities(CancellationToken cancellationToken)
            => Ok(await _universityService.GetUniversitiesAsync(cancellationToken));

        // GET: api/universities/1
        [Authorize]
        [HttpGet("{universityId:int}")]
        public async Task<IActionResult> GetUniversity(int universityId, CancellationToken cancellationToken)
        {
            var result = await _universityService.GetUniversityByIdAsync(universityId, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // POST: api/universities
        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<IActionResult> CreateUniversity(UniversityCreateDto request, CancellationToken cancellationToken)
        {
            var result = await _universityService.CreateUniversityAsync(request, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return CreatedAtAction(nameof(GetUniversity), new { universityId = result.Data!.ID }, result.Data);
        }

        // PUT: api/universities/1
        [Authorize(Roles = "Admin")]
        [HttpPut("{universityId:int}")]
        public async Task<IActionResult> UpdateUniversity(int universityId, UniversityUpdateDto request, CancellationToken cancellationToken)
        {
            var result = await _universityService.UpdateUniversityAsync(universityId, request, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // DELETE: api/universities/1
        [Authorize(Roles = "Admin")]
        [HttpDelete("{universityId:int}")]
        public async Task<IActionResult> DeleteUniversity(int universityId, CancellationToken cancellationToken)
        {
            var result = await _universityService.DeleteUniversityAsync(universityId, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }
    }
}