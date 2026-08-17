using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos;
using TAUPortal.Dtos.Instructor;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class InstructorService : IInstructorService
    {
        private readonly TAUPortalDbContext _context;

        public InstructorService(TAUPortalDbContext context)
        {
            _context = context;
        }

        public async Task<List<InstructorDetailsDto>> GetInstructorsAsync()
        {
            return await _context.Instructors.Select(i => new InstructorDetailsDto(
                i.ID,
                i.Person.FirstName,
                i.Person.LastName,
                i.Person.FatherName,
                i.Person.User == null ? null : i.Person.User!.Username,
                i.Person.User == null ? null : i.Person.User.UniversityEmail,
                i.Person.Phone,
                i.Person.BirthDate,
                i.Department.DepartmentName))
                .ToListAsync();
        }
        public async Task<InstructorDetailsDto?> GetInstructorByIdAsync(int instructorId)
        {
            return await _context.Instructors
                .Where(i => i.ID == instructorId)
                .Select(i => new InstructorDetailsDto(
                    i.ID,
                    i.Person.FirstName,
                    i.Person.LastName,
                    i.Person.FatherName,
                    i.Person.User == null ? null : i.Person.User!.Username,
                    i.Person.User == null ? null : i.Person.User!.UniversityEmail,
                    i.Person.Phone,
                    i.Person.BirthDate,
                    i.Department.DepartmentName))
                .FirstOrDefaultAsync();
        }
        public async Task<InstructorDetailsDto?> GetInstructorByPersonIdAsync(int personId)
        {
            return await _context.Instructors
                .Where(i => i.PersonID == personId)
                .Select(i => new InstructorDetailsDto(
                    i.ID,
                    i.Person.FirstName,
                    i.Person.LastName,
                    i.Person.FatherName,
                    i.Person.User == null ? null : i.Person.User!.Username,
                    i.Person.User == null ? null : i.Person.User!.UniversityEmail,
                    i.Person.Phone,
                    i.Person.BirthDate,
                    i.Department.DepartmentName))
                .FirstOrDefaultAsync();

        }
        public async Task<InstructorDetailsDto?> CreateInstructorAsync(InstructorCreateDto request)
        {
            var person = await _context.People.Include(p => p.User).FirstOrDefaultAsync(p => p.ID == request.PersonId);

            if (person == null)
                return null;

            var department = await _context.Departments
                .FirstOrDefaultAsync(d => d.ID == request.DepartmentId);

            if (department == null)
                return null;

            var instructor = new Instructor
            {
                PersonID = request.PersonId,
            };

            _context.Instructors.Add(instructor);
            await _context.SaveChangesAsync();

            return new InstructorDetailsDto(
                instructor.ID,
                person.FirstName,
                person.LastName,
                person.FatherName,
                person.User?.Username,
                person.User?.UniversityEmail,
                person.Phone,
                person.BirthDate,
                department.DepartmentName);
        }

        public async Task<InstructorDetailsDto?> UpdateInstructorAsync(int instructorId, InstructorUpdateDto request)
        {
            var instructor = await _context.Instructors
                .Include(i => i.Person)
                    .ThenInclude(p => p.User)
                .Include(i => i.Department)
                .FirstOrDefaultAsync(i => i.ID == instructorId);

            if (instructor == null)
                return null;
            
            var department = await _context.Departments.FirstOrDefaultAsync(d => d.ID == request.DepartmentId);

            if (department == null)
                return null;

            instructor.DepartmentID = request.DepartmentId;
            instructor.Department = department;

            await _context.SaveChangesAsync();

            return new InstructorDetailsDto(
                instructor.ID,
                instructor.Person.FirstName,
                instructor.Person.LastName,
                instructor.Person.FatherName,
                instructor.Person.User?.Username,
                instructor.Person.User?.UniversityEmail,
                instructor.Person.Phone,
                instructor.Person.BirthDate,
                instructor.Department.DepartmentName);
        }

        public async Task<ServiceResult<InstructorDetailsDto>> DeleteInstructorAsync(int instructorId)
        {
            var instructor = await _context.Instructors
                .Include(i => i.Person)
                    .ThenInclude(p => p.User)
                .Include(i => i.Department)
                .FirstOrDefaultAsync(i => i.ID == instructorId);

            if (instructor == null)
            {
                return new ServiceResult<InstructorDetailsDto>
                {
                    Success = false,
                    ErrorMessage = "Instructor not found."
                };
            }

            var instructorDetails = new InstructorDetailsDto(
                instructor.ID,
                instructor.Person.FirstName,
                instructor.Person.LastName,
                instructor.Person.FatherName,
                instructor.Person.User?.Username,
                instructor.Person.User?.UniversityEmail,
                instructor.Person.Phone,
                instructor.Person.BirthDate,
                instructor.Department.DepartmentName);

            _context.Instructors.Remove(instructor);
            await _context.SaveChangesAsync();

            return new ServiceResult<InstructorDetailsDto>
            {
                Success = true,
                Data = instructorDetails
            };
        }
    }
}
