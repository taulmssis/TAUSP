using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Semester;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;

namespace TAUPortal.Controllers
{
    [Route("api/semesters")]
    [ApiController]
    public class SemesterController : ControllerBase
    {
        private readonly ISemesterService _semesterService;
        public SemesterController(ISemesterService semesterService) => _semesterService = semesterService;

        // GET: api/semesters
        [Authorize]
        [HttpGet]
        public async Task<IActionResult> GetSemesters(CancellationToken cancellationToken)
            => Ok(await _semesterService.GetSemestersAsync(cancellationToken));

        // GET: api/semesters/{id}
        [Authorize]
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id, CancellationToken cancellationToken)
        {
            var result = await _semesterService.GetSemesterByIdAsync(id, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // POST: api/semesters
        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<IActionResult> Create(SemesterCreateDto request, CancellationToken cancellationToken)
        {
            var result = await _semesterService.CreateSemesterAsync(request, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return CreatedAtAction(nameof(GetById), new { id = result.Data!.ID }, result.Data);
        }

        // PUT: api/semesters/{id}
        [Authorize(Roles = "Admin")]
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, SemesterUpdateDto request, CancellationToken cancellationToken)
        {
            var result = await _semesterService.UpdateSemesterAsync(id, request, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // PUT: api/semesters/{id}/registration-window
        [Authorize(Roles = "Admin")]
        [HttpPut("{id}/registration-window")]
        public async Task<IActionResult> SetRegistrationWindow(int id, SemesterRegistrationWindowDto request, CancellationToken cancellationToken)
        {
            var result = await _semesterService.SetRegistrationWindowAsync(id, request, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // DELETE: api/semesters/{id}
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
        {
            var result = await _semesterService.DeleteSemesterAsync(id, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }
    }
}
