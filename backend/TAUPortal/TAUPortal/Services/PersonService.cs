using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Person;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class PersonService : IPersonService
    {
        private readonly TAUPortalDbContext _context;

        public PersonService(TAUPortalDbContext context)
        {
            _context = context;
        }

        private static readonly Expression<Func<Person, PersonDetailsDto>> ProjectToDto =
            p => new PersonDetailsDto(
                p.ID,
                p.FirstName,
                p.LastName,
                p.FatherName,
                p.BirthDate,
                p.Phone,
                p.PersonalEmail,
                p.Nationality,
                p.Country,
                p.City,
                p.Address,
                p.Gender
            );

        private static readonly Func<Person, PersonDetailsDto> ToDto = ProjectToDto.Compile();

        public async Task<ServiceResult<List<PersonDetailsDto>>> GetPeopleAsync(
            int page,
            int pageSize,
            CancellationToken cancellationToken = default)
        {
            if (page < 1)
                page = 1;

            if (pageSize < 1)
                pageSize = 20;

            var people = await _context.People
                .AsNoTracking()
                .OrderBy(p => p.ID)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(ProjectToDto)
                .ToListAsync(cancellationToken);
            return new ServiceResult<List<PersonDetailsDto>>
            {
                Success = true,
                Data = people
            };
        }

        public async Task<ServiceResult<PersonDetailsDto>> GetPersonByIdAsync(
            int id,
            CancellationToken cancellationToken = default)
        {
            var person = await _context.People
                .AsNoTracking()
                .Where(p => p.ID == id)
                .Select(ProjectToDto)
                .FirstOrDefaultAsync(cancellationToken);

            if (person == null)
                return Fail<PersonDetailsDto>(ErrorType.NotFound, "Person not found.");

            return new ServiceResult<PersonDetailsDto>
            {
                Success = true,
                Data = person
            };
        }

        public async Task<ServiceResult<PersonDetailsDto>> UpdatePersonAsync(
            int id,
            PersonUpdateDto request,
            CancellationToken cancellationToken = default)
        {
            var person = await _context.People
                .FirstOrDefaultAsync(p => p.ID == id, cancellationToken);

            if (person == null)
                return Fail<PersonDetailsDto>(ErrorType.NotFound, "Person not found.");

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

            if (request.PersonalEmail != null)
                person.PersonalEmail = request.PersonalEmail;

            if (request.Nationality != null)
                person.Nationality = request.Nationality;

            if (request.Country != null)
                person.Country = request.Country;

            if (request.City != null)
                person.City = request.City;

            if (request.Address != null)
                person.Address = request.Address;

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return Fail<PersonDetailsDto>(ErrorType.Conflict, "This person was modified by someone else. Please reload and try again.");
            }
            catch (DbUpdateException)
            {
                return Fail<PersonDetailsDto>(ErrorType.Conflict, "Could not update person due to a data conflict.");
            }

            return new ServiceResult<PersonDetailsDto>
            {
                Success = true,
                Data = ToDto(person)
            };
        }
        public async Task<ServiceResult<PersonDetailsDto>> CreatePersonAsync(
            PersonCreateDto request,
            CancellationToken cancellationToken = default)
        {
            var existingPerson = await _context.People
                .AnyAsync(p =>
                p.FirstName == request.FirstName &&
                p.LastName == request.LastName &&
                p.FatherName == request.FatherName &&
                p.BirthDate == request.BirthDate &&
                p.Phone == request.Phone, cancellationToken);

            if (existingPerson)
            {
                return Fail<PersonDetailsDto>(ErrorType.Conflict, "A person with the same personal information already exists.");
            }
            var person = new Person
            {
                FirstName = request.FirstName,
                LastName = request.LastName,
                FatherName = request.FatherName,
                Phone = request.Phone,
                BirthDate = request.BirthDate,
                Gender = request.Gender,
                PersonalEmail = request.PersonalEmail,
                Nationality = request.Nationality,
                Country = request.Country,
                City = request.City,
                Address = request.Address
            };

            _context.People.Add(person);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail<PersonDetailsDto>(ErrorType.Conflict, "Could not create person due to a data conflict.");
            }

            return new ServiceResult<PersonDetailsDto>
            {
                Success = true,
                Data = ToDto(person)
            };
        }

        public async Task<ServiceResult<PersonDetailsDto>> DeletePersonAsync(
            int id,
            CancellationToken cancellationToken = default)
        {
            var person = await _context.People
                .FirstOrDefaultAsync(p => p.ID == id, cancellationToken);

            if (person == null)
            {
                return Fail<PersonDetailsDto>(ErrorType.NotFound, "Person not found.");
            }

            var personDetails = ToDto(person);

            _context.People.Remove(person);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail<PersonDetailsDto>(ErrorType.Conflict, "Cannot delete this person because related records still reference them.");
            }
            return new ServiceResult<PersonDetailsDto>
            {
                Success = true,
                Data = personDetails
            };
        }

        private static ServiceResult<T> Fail<T>(ErrorType errorType, string? message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };

    }
}