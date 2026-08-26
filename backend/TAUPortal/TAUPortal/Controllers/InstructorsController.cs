using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos;
using TAUPortal.Dtos.Instructor;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;

namespace TAUPortal.Controllers
{
    [Route("api/instructors")]
    [ApiController]
    public class InstructorsController : ControllerBase
    {
        private readonly IInstructorService _instructorService;

        public InstructorsController(IInstructorService instructorService)
        {
            _instructorService = instructorService;
        }

        // GET: api/instructors
        [Authorize(Roles = "Admin")]
        [HttpGet]
        public async Task<IActionResult> GetInstructors(CancellationToken cancellationToken)
        {
            var result = await _instructorService.GetInstructorsAsync(cancellationToken);

            return Ok(result.Data);
        }

        // GET: api/instructors/{id}
        [Authorize(Roles = "Admin")]
        [HttpGet("{id}")]
        public async Task<IActionResult> GetInstructorById(int id, CancellationToken cancellationToken)
        {
            var result = await _instructorService.GetInstructorByIdAsync(id, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // NOTE: "me", "me/sections", "me/sections/{id}/students" and all
        // "me/managed-department/..." actions used to live here. They duplicated
        // InstructorMeController (api/instructors/me/...) one-for-one, so they were removed
        // from this controller - it is now Admin-only instructor management, and
        // InstructorMeController is the single home for "my own data" endpoints.

        // POST: api/instructors/create
        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<IActionResult> CreateInstructor(
            InstructorCreateDto request,
            CancellationToken cancellationToken)
        {
            var result = await _instructorService.CreateInstructorAsync(request, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return CreatedAtAction(
                nameof(GetInstructorById),
                new { id = result.Data!.InstructorId },
                result.Data
            );
        }

        // PUT: api/instructors/{id}/update
        [Authorize(Roles = "Admin")]
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateInstructor(
            int id,
            InstructorUpdateDto request,
            CancellationToken cancellationToken)
        {
            var result = await _instructorService.UpdateInstructorAsync(id, request, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // DELETE: api/instructors/{id}
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteInstructor(int id, CancellationToken cancellationToken)
        {
            var result = await _instructorService.DeleteInstructorAsync(id, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }
    }
}
