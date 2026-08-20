using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Student;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class StudentService : IStudentService
    {
        private readonly TAUPortalDbContext _context;

        public StudentService(TAUPortalDbContext context)
        {
            _context = context;
        }

        private static readonly Expression<Func<Student, StudentDetailsDto>> ProjectToDto =
            s => new StudentDetailsDto(
                s.ID,
                s.Person.FirstName,
                s.Person.LastName,
                s.Person.FatherName,
                s.Person.User != null
                    ? s.Person.User.UniversityEmail
                    : null,
                s.Person.PersonalEmail,
                s.Person.Phone,
                s.Person.BirthDate,
                s.AdmissionDate,
                s.Department.DepartmentName,
                s.CurrentCGPA,
                s.Person.Nationality,
                s.Person.Country,
                s.Person.City,
                s.Person.Address,
                s.Person.Gender
            );

        private static readonly Func<Student, StudentDetailsDto> ToDto =
            ProjectToDto.Compile();

        public async Task<ServiceResult<List<StudentDetailsDto>>> GetStudentsAsync(
            CancellationToken cancellationToken = default)
        {
            var students = await _context.Students
                .AsNoTracking()
                .OrderBy(s => s.ID)
                .Select(ProjectToDto)
                .ToListAsync(cancellationToken);

            return new ServiceResult<List<StudentDetailsDto>>
            {
                Success = true,
                Data = students
            };
        }

        public async Task<ServiceResult<StudentDetailsDto>> GetStudentByIdAsync(
            int studentId,
            CancellationToken cancellationToken = default)
        {
            var student = await _context.Students
                .AsNoTracking()
                .Where(s => s.ID == studentId)
                .Select(ProjectToDto)
                .FirstOrDefaultAsync(cancellationToken);

            if (student == null)
            {
                return new ServiceResult<StudentDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Student not found."
                };
            }

            return new ServiceResult<StudentDetailsDto>
            {
                Success = true,
                Data = student
            };
        }

        public async Task<ServiceResult<StudentDetailsDto>> GetStudentByPersonIdAsync(
            int personId,
            CancellationToken cancellationToken = default)
        {
            var student = await _context.Students
                .AsNoTracking()
                .Where(s => s.PersonID == personId)
                .Select(ProjectToDto)
                .FirstOrDefaultAsync(cancellationToken);

            if (student == null)
            {
                return new ServiceResult<StudentDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Student not found."
                };
            }

            return new ServiceResult<StudentDetailsDto>
            {
                Success = true,
                Data = student
            };
        }

        public async Task<ServiceResult<StudentDetailsDto>> CreateStudentAsync(
            StudentCreateDto request,
            CancellationToken cancellationToken = default)
        {
            var person = await _context.People
                .Include(p => p.User)
                .FirstOrDefaultAsync(p => p.ID == request.PersonId, cancellationToken);

            if (person == null)
            {
                return new ServiceResult<StudentDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Person not found."
                };
            }

            var existingStudent = await _context.Students
                .AnyAsync(s => s.PersonID == request.PersonId, cancellationToken);

            if (existingStudent)
            {
                return new ServiceResult<StudentDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "This person is already a student."
                };
            }

            var department = await _context.Departments
                .FirstOrDefaultAsync(d => d.ID == request.DepartmentId, cancellationToken);

            if (department == null)
            {
                return new ServiceResult<StudentDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Department not found."
                };
            }

            var student = new Student
            {
                PersonID = request.PersonId,
                AdmissionDate = request.AdmissionDate,
                DepartmentID = request.DepartmentId,
                CurrentCGPA = request.CurrentCGPA,
                Person = person,
                Department = department
            };

            _context.Students.Add(student);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return new ServiceResult<StudentDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "Could not create student due to a data conflict."
                };
            }

            return new ServiceResult<StudentDetailsDto>
            {
                Success = true,
                Data = ToDto(student)
            };
        }

        public async Task<ServiceResult<StudentDetailsDto>> UpdateStudentByIdAsync(
            int studentId,
            StudentUpdateDto request,
            CancellationToken cancellationToken = default)
        {
            var student = await _context.Students
                .Include(s => s.Person)
                    .ThenInclude(p => p.User)
                .Include(s => s.Department)
                .FirstOrDefaultAsync(s => s.ID == studentId, cancellationToken);

            if (student == null)
            {
                return new ServiceResult<StudentDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Student not found."
                };
            }

            if (request.AdmissionDate.HasValue)
                student.AdmissionDate = request.AdmissionDate.Value;

            if (request.DepartmentID.HasValue)
            {
                var department = await _context.Departments
                    .FirstOrDefaultAsync(d => d.ID == request.DepartmentID.Value, cancellationToken);

                if (department == null)
                {
                    return new ServiceResult<StudentDetailsDto>
                    {
                        Success = false,
                        ErrorType = ErrorType.NotFound,
                        ErrorMessage = "Department not found."
                    };
                }

                student.DepartmentID = request.DepartmentID.Value;
                student.Department = department;
            }

            if (request.CurrentCGPA.HasValue)
                student.CurrentCGPA = request.CurrentCGPA.Value;

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return new ServiceResult<StudentDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "This student was modified by someone else. Please reload and try again."
                };
            }

            return new ServiceResult<StudentDetailsDto>
            {
                Success = true,
                Data = ToDto(student)
            };
        }

        public async Task<ServiceResult<StudentDetailsDto>> DeleteStudentAsync(
            int studentId,
            CancellationToken cancellationToken = default)
        {
            var student = await _context.Students
                .Include(s => s.Person)
                    .ThenInclude(p => p.User)
                .Include(s => s.Department)
                .FirstOrDefaultAsync(
                    s => s.ID == studentId,
                    cancellationToken);

            if (student == null)
            {
                return new ServiceResult<StudentDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Student not found."
                };
            }

            var studentDetails = ToDto(student);

            _context.Students.Remove(student);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return new ServiceResult<StudentDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "Cannot delete this student because related records still reference them."
                };
            }

            return new ServiceResult<StudentDetailsDto>
            {
                Success = true,
                Data = studentDetails
            };
        }
    }
}