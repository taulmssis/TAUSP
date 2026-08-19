using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos;
using TAUPortal.Dtos.Instructor;
using TAUPortal.Dtos.Section;
using TAUPortal.Dtos.Student;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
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
        public async Task<List<SectionDetailsDto>> GetMySectionsAsync(int instructorId)
        {
            var personId = await _context.Instructors
                .Where(i => i.ID == instructorId)
                .Select(i => i.PersonID)
                .FirstOrDefaultAsync();

            Console.WriteLine($"Instructor ID: {instructorId}");
            Console.WriteLine($"Resolved Person ID: {personId}");

            return await _context.Sections
                .Where(s => s.Staff.Any(ss =>
                    ss.PersonID == personId &&
                    ss.Role == SectionRole.Instructor))
                .Select(s => new SectionDetailsDto(
                    s.ID,
                    s.SectionCode,
                    s.Course.CourseCode,
                    s.Course.CourseName,
                    s.Semester.Name,
                    s.Capacity,
                    s.Enrollments.Count()
                ))
                .ToListAsync();
        }
        public async Task<ServiceResult<List<StudentDetailsDto>>> GetMySectionStudentsAsync(
            int instructorId,
            int sectionId)
        {
            var section = await _context.Sections
                .Include(s => s.Staff)
                .FirstOrDefaultAsync(s => s.ID == sectionId);

            if (section == null)
            {
                return new ServiceResult<List<StudentDetailsDto>>
                {
                    Success = false,
                    ErrorMessage = "Section not found."
                };
            }

            var personId = await _context.Instructors
                .Where(i => i.ID == instructorId)
                .Select(i => i.PersonID)
                .FirstOrDefaultAsync();

            var isInstructor = section.Staff.Any(ss =>
                ss.PersonID == personId &&
                ss.Role == SectionRole.Instructor);

            if (!isInstructor)
            {
                return new ServiceResult<List<StudentDetailsDto>>
                {
                    Success = false,
                    ErrorMessage = "You are not authorized to access this section."
                };
            }

            var students = await _context.Enrollments
                .Where(e => e.SectionID == sectionId)
                .Select(e => new StudentDetailsDto(
                    e.Student.ID,
                    e.Student.Person.FirstName,
                    e.Student.Person.LastName,
                    e.Student.Person.FatherName,
                    e.Student.Person.User != null
                        ? e.Student.Person.User.UniversityEmail
                        : null,
                    e.Student.Person.PersonalEmail,
                    e.Student.Person.Phone,
                    e.Student.Person.BirthDate,
                    e.Student.AdmissionDate,
                    e.Student.Department.DepartmentName,
                    e.Student.CurrentCGPA,
                    e.Student.Person.Nationality,
                    e.Student.Person.Country,
                    e.Student.Person.City,
                    e.Student.Person.Address,
                    e.Student.Person.Gender
                ))
                .ToListAsync();

            return new ServiceResult<List<StudentDetailsDto>>
            {
                Success = true,
                Data = students
            };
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
                PersonID = person.ID,
                DepartmentID = department.ID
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
