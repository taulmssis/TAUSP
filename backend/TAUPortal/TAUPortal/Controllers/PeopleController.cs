using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Person;
using TAUPortal.Interfaces;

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
        public async Task<IActionResult> GetPeople()
        {
            var people = await _personService.GetPeopleAsync();

            return Ok(people);
        }

        // GET: api/people/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> GetPersonById(int id)
        {
            var person = await _personService.GetPersonByIdAsync(id);

            if (person == null)
                return NotFound("Person not found");

            return Ok(person);
        }

        // POST: api/people/create-person
        [HttpPost("create-person")]
        public async Task<IActionResult> CreatePerson(PersonCreateDto request)
        {
            var person = await _personService.CreatePersonAsync(request);

            if (person == null)
                return NotFound();

            return CreatedAtAction(
                nameof(GetPersonById),
                new { id = person.PersonId },
                person                        
            );
        }

        // PUT: api/people/{id}/update
        [HttpPut("{id}/update")]
        public async Task<IActionResult> UpdatePerson(int id, PersonUpdateDto request)
        {
            var person = await _personService.UpdatePersonByIdAsync(id, request);

            if (person == null)
                return NotFound("Person not found");

            return Ok(person);
        }

        // DELETE: api/people/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeletePerson(int id)
        {
            var result = await _personService.DeletePersonByIdAsync(id);

            if (!result.Success)
                return NotFound(result.ErrorMessage);

            return Ok(result.Data);
        }
    }
}
