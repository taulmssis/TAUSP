using System.Linq.Expressions;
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

        private static readonly Expression<Func<Instructor, InstructorDetailsDto>> ProjectToDto =
            i => new InstructorDetailsDto(
                i.ID,
                i.Person.FirstName,
                i.Person.LastName,
                i.Person.FatherName,
                i.Person.User != null ? i.Person.User.UniversityEmail : null,
                i.Person.Phone,
                i.Person.BirthDate,
                i.Department.DepartmentName
            );

        private static readonly Func<Instructor, InstructorDetailsDto> ToDto = ProjectToDto.Compile();

        public async Task<ServiceResult<List<InstructorDetailsDto>>> GetInstructorsAsync(
            CancellationToken cancellationToken = default)
        {
            var instructors = await _context.Instructors
                .AsNoTracking()
                .OrderBy(i => i.ID)
                .Select(ProjectToDto)
                .ToListAsync(cancellationToken);

            return new ServiceResult<List<InstructorDetailsDto>>
            {
                Success = true,
                Data = instructors
            };
        }

        public async Task<ServiceResult<InstructorDetailsDto>> GetInstructorByIdAsync(
            int instructorId,
            CancellationToken cancellationToken = default)
        {
            var instructor = await _context.Instructors
                .AsNoTracking()
                .Where(i => i.ID == instructorId)
                .Select(ProjectToDto)
                .FirstOrDefaultAsync(cancellationToken);

            if (instructor == null)
            {
                return new ServiceResult<InstructorDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Instructor not found."
                };
            }

            return new ServiceResult<InstructorDetailsDto>
            {
                Success = true,
                Data = instructor
            };
        }

        public async Task<ServiceResult<InstructorDetailsDto>> GetInstructorByPersonIdAsync(
            int personId,
            CancellationToken cancellationToken = default)
        {
            var instructor = await _context.Instructors
                .AsNoTracking()
                .Where(i => i.PersonID == personId)
                .Select(ProjectToDto)
                .FirstOrDefaultAsync(cancellationToken);

            if (instructor == null)
            {
                return new ServiceResult<InstructorDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Instructor not found."
                };
            }

            return new ServiceResult<InstructorDetailsDto>
            {
                Success = true,
                Data = instructor
            };
        }

        public async Task<ServiceResult<List<SectionDetailsDto>>> GetMySectionsAsync(
            int instructorId,
            CancellationToken cancellationToken = default)
        {
            var instructorExists = await _context.Instructors
                .AnyAsync(i => i.ID == instructorId, cancellationToken);

            if (!instructorExists)
            {
                return new ServiceResult<List<SectionDetailsDto>>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Instructor not found."
                };
            }

            var personId = await _context.Instructors
                .Where(i => i.ID == instructorId)
                .Select(i => i.PersonID)
                .FirstOrDefaultAsync(cancellationToken);

            var sections = await _context.Sections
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
                .ToListAsync(cancellationToken);

            return new ServiceResult<List<SectionDetailsDto>>
            {
                Success = true,
                Data = sections
            };
        }

        public async Task<ServiceResult<List<StudentDetailsDto>>> GetMySectionStudentsAsync(
            int instructorId,
            int sectionId,
            CancellationToken cancellationToken = default)
        {
            var section = await _context.Sections
                .Include(s => s.Staff)
                .FirstOrDefaultAsync(s => s.ID == sectionId, cancellationToken);

            if (section == null)
            {
                return new ServiceResult<List<StudentDetailsDto>>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Section not found."
                };
            }

            var personId = await _context.Instructors
                .Where(i => i.ID == instructorId)
                .Select(i => i.PersonID)
                .FirstOrDefaultAsync(cancellationToken);

            var isInstructor = section.Staff.Any(ss =>
                ss.PersonID == personId &&
                ss.Role == SectionRole.Instructor);

            if (!isInstructor)
            {
                return new ServiceResult<List<StudentDetailsDto>>
                {
                    Success = false,
                    ErrorType = ErrorType.Forbidden,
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
                .ToListAsync(cancellationToken);

            return new ServiceResult<List<StudentDetailsDto>>
            {
                Success = true,
                Data = students
            };
        }

        public async Task<ServiceResult<InstructorDetailsDto>> CreateInstructorAsync(
            InstructorCreateDto request,
            CancellationToken cancellationToken = default)
        {
            var person = await _context.People
                .Include(p => p.User)
                .FirstOrDefaultAsync(p => p.ID == request.PersonId, cancellationToken);

            if (person == null)
            {
                return new ServiceResult<InstructorDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Person not found."
                };
            }

            var department = await _context.Departments
                .FirstOrDefaultAsync(d => d.ID == request.DepartmentId, cancellationToken);

            if (department == null)
            {
                return new ServiceResult<InstructorDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Department not found."
                };
            }

            var existingInstructor = await _context.Instructors
                .AnyAsync(i => i.PersonID == request.PersonId, cancellationToken);

            if (existingInstructor)
            {
                return new ServiceResult<InstructorDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "This person is already an instructor."
                };
            }

            var instructor = new Instructor
            {
                PersonID = person.ID,
                DepartmentID = department.ID
            };

            _context.Instructors.Add(instructor);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return new ServiceResult<InstructorDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "Could not create instructor due to a data conflict."
                };
            }

            return new ServiceResult<InstructorDetailsDto>
            {
                Success = true,
                Data = new InstructorDetailsDto(
                    instructor.ID,
                    person.FirstName,
                    person.LastName,
                    person.FatherName,
                    person.User?.UniversityEmail,
                    person.Phone,
                    person.BirthDate,
                    department.DepartmentName)
            };
        }

        public async Task<ServiceResult<InstructorDetailsDto>> UpdateInstructorAsync(
            int instructorId,
            InstructorUpdateDto request,
            CancellationToken cancellationToken = default)
        {
            var instructor = await _context.Instructors
                .Include(i => i.Person)
                    .ThenInclude(p => p.User)
                .Include(i => i.Department)
                .FirstOrDefaultAsync(i => i.ID == instructorId, cancellationToken);

            if (instructor == null)
            {
                return new ServiceResult<InstructorDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Instructor not found."
                };
            }

            var department = await _context.Departments
                .FirstOrDefaultAsync(d => d.ID == request.DepartmentId, cancellationToken);

            if (department == null)
            {
                return new ServiceResult<InstructorDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Department not found."
                };
            }

            instructor.DepartmentID = request.DepartmentId;
            instructor.Department = department;

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return new ServiceResult<InstructorDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "This instructor was modified by someone else. Please reload and try again."
                };
            }

            return new ServiceResult<InstructorDetailsDto>
            {
                Success = true,
                Data = ToDto(instructor)
            };
        }

        public async Task<ServiceResult<InstructorDetailsDto>> DeleteInstructorAsync(
            int instructorId,
            CancellationToken cancellationToken = default)
        {
            var instructor = await _context.Instructors
                .Include(i => i.Person)
                    .ThenInclude(p => p.User)
                .Include(i => i.Department)
                .FirstOrDefaultAsync(i => i.ID == instructorId, cancellationToken);

            if (instructor == null)
            {
                return new ServiceResult<InstructorDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Instructor not found."
                };
            }

            var instructorDetails = ToDto(instructor);

            _context.Instructors.Remove(instructor);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return new ServiceResult<InstructorDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "Cannot delete this instructor because related records still reference them."
                };
            }

            return new ServiceResult<InstructorDetailsDto>
            {
                Success = true,
                Data = instructorDetails
            };
        }
    }
}