using TAUPortal.Interfaces;
using TAUPortal.Data;
using TAUPortal.Models.Tables;
using Microsoft.EntityFrameworkCore;
using TAUPortal.Dtos;
using TAUPortal.Models.Common;

namespace TAUPortal.Services
{
    public class PersonService : IPersonService
    {
        private readonly TAUPortalDbContext _context;
        public PersonService (TAUPortalDbContext context)
        {
            _context = context;
        }

        public async Task<List<Person>> GetPeopleAsync()
        {
            return await _context.People.ToListAsync();
        }
        public async Task<Person?> GetPersonByIdAsync(int id)
        {
            return await _context.People.FirstOrDefaultAsync(p => p.ID == id);
        }
        public async Task<Person?> UpdatePersonByIdAsync(int id, PersonUpdateDto request)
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

            return person;

        }

        public async Task<Person?> CreatePersonAsync(PersonCreateDto request){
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
            return person;
        }

        public async Task<ServiceResult<Person>> DeletePersonByIdAsync(int id)
        {
            var person = await _context.People.FirstOrDefaultAsync(p => p.ID == id);
            
            if (person == null)
            {
                return new ServiceResult<Person> { Success = false , ErrorMessage = "Person not found"};
            }

            _context.People.Remove(person);
            await _context.SaveChangesAsync();

            return new ServiceResult<Person> { Success = true, Data = person };
        }

    }
}
