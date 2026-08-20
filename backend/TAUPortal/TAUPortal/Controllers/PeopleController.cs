using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Person;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;

namespace TAUPortal.Controllers
{
    [Route("api/people")]
    [ApiController]
    //[Authorize(Roles = "Admin")]
    public class PeopleController : ControllerBase
    {
        private readonly IPersonService _personService;

        public PeopleController(IPersonService personService)
        {
            _personService = personService;
        }

        // GET: api/people
        [HttpGet]
        public async Task<IActionResult> GetPeople(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20,
            CancellationToken cancellationToken = default)
        {
            var result = await _personService.GetPeopleAsync(page, pageSize, cancellationToken);

            return Ok(result.Data);
        }

        // GET: api/people/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> GetPersonById(
            int id,
            CancellationToken cancellationToken = default)
        {
            var result = await _personService.GetPersonByIdAsync(id, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // POST: api/people/create
        [HttpPost("create")]
        public async Task<IActionResult> CreatePerson(
            PersonCreateDto request,
            CancellationToken cancellationToken = default)
        {
            var result = await _personService.CreatePersonAsync(request, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return CreatedAtAction(
                nameof(GetPersonById),
                new { id = result.Data!.PersonId },
                result.Data
            );
        }

        // PUT: api/people/{id}/update
        [HttpPut("{id}/update")]
        public async Task<IActionResult> UpdatePerson(
            int id,
            PersonUpdateDto request,
            CancellationToken cancellationToken = default)
        {
            var result = await _personService.UpdatePersonByIdAsync(id, request, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // DELETE: api/people/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeletePerson(
            int id,
            CancellationToken cancellationToken = default)
        {
            var result = await _personService.DeletePersonByIdAsync(id, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return NoContent();
        }
    }
}