using TAUPortal.Interfaces;
using TAUPortal.Data;
using TAUPortal.Models.Tables;
using Microsoft.EntityFrameworkCore;
using TAUPortal.Models.Common;
using TAUPortal.Dtos.Person;

namespace TAUPortal.Services
{
    public class PersonService : IPersonService
    {
        private readonly TAUPortalDbContext _context;
        public PersonService (TAUPortalDbContext context)
        {
            _context = context;
        }

        public async Task<List<PersonDetailsDto>> GetPeopleAsync()
        {
            return await _context.People.Select(p => new PersonDetailsDto(p.ID, p.FirstName, p.LastName, p.FatherName, p.BirthDate, p.Phone, p.Gender)).ToListAsync();
        }
        public async Task<PersonDetailsDto?> GetPersonByIdAsync(int id)
        {
            var person = await _context.People.FirstOrDefaultAsync(p => p.ID == id);
            if (person == null)
                return null;
            return new PersonDetailsDto(person.ID, person.FirstName, person.LastName, person.FatherName, person.BirthDate, person.Phone, person.Gender);
        }
        public async Task<PersonDetailsDto?> UpdatePersonByIdAsync(int id, PersonUpdateDto request)
        {
            var person = await _context.People.FirstOrDefaultAsync(p => p.ID == id);

            if (person == null)
                return null;

            if (request.FirstName != null)
                person.FirstName = request.FirstName;

            if (request.LastName != null)
                person.LastName = request.LastName;

            if (request.FatherName != null)
                person.FatherName = request.FatherName;

            if (request.BirthDate.HasValue)
                person.BirthDate = request.BirthDate.Value;

            if (request.Phone != null)
                person.Phone = request.Phone;

            if (request.Gender.HasValue)
                person.Gender = request.Gender.Value;

            await _context.SaveChangesAsync();

            return new PersonDetailsDto(person.ID, person.FirstName, person.LastName, person.FatherName, person.BirthDate, person.Phone, person.Gender);

        }

        public async Task<PersonDetailsDto?> CreatePersonAsync(PersonCreateDto request){
            var person = new Person {
                FirstName = request.FirstName,
                LastName = request.LastName,
                FatherName = request.FatherName,
                Phone = request.Phone,
                BirthDate = request.BirthDate,
                Gender = request.Gender
            };

            _context.People.Add(person);
            await _context.SaveChangesAsync();
            return new PersonDetailsDto(person.ID, person.FirstName, person.LastName, person.FatherName, person.BirthDate, person.Phone, person.Gender);
        }

        public async Task<ServiceResult<PersonDetailsDto>> DeletePersonByIdAsync(int id)
        {
            var person = await _context.People.FirstOrDefaultAsync(p => p.ID == id);
            
            if (person == null)
            {
                return new ServiceResult<PersonDetailsDto> { Success = false , ErrorMessage = "Person not found"};
            }

            var personDetails = new PersonDetailsDto(person.ID, person.FirstName, person.LastName, person.FatherName, person.BirthDate, person.Phone, person.Gender);

            _context.People.Remove(person);
            await _context.SaveChangesAsync();

            return new ServiceResult<PersonDetailsDto> { Success = true, Data = personDetails
        };
        }

    }
}
