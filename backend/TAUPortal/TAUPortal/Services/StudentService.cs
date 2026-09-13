using Microsoft.EntityFrameworkCore;
using System.Linq.Expressions;
using TAUPortal.Data;
using TAUPortal.Dtos.Student;
using TAUPortal.Helpers;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class StudentService : IStudentService
    {
        private readonly TAUPortalDbContext _context;
        private readonly StudentNumberSequenceService _sequenceService;

        public StudentService(TAUPortalDbContext context, StudentNumberSequenceService sequenceService)
        {
            _context = context;
            _sequenceService = sequenceService;
        }

        // Project directly into DTO, incorporating the active semester name as a subquery
        private static Expression<Func<Student, StudentDetailsDto>> ProjectToDto(TAUPortalDbContext db) =>
            s => new StudentDetailsDto(
                s.ID,
                s.StudentNumber,
                s.Person.FirstName,
                s.Person.LastName,
                s.Person.FatherName,
                s.Person.User != null ? s.Person.User.UniversityEmail : null,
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
                s.Person.Gender,
                db.Semesters.Where(sem => sem.IsActive).Select(sem => sem.Name).FirstOrDefault(),
                s.PersonID,
                // CHANGED: currently-active enrollments so the frontend has something
                // real to show under "Enrolled Sections" - this used to be entirely
                // absent from the DTO.
                s.Enrollments
                    .Where(e => e.Status == EnrollmentStatus.Enrolled)
                    .Select(e => new StudentEnrolledSectionDto(e.Section.ID, e.Section.Course.CourseCode, e.Section.SectionCode))
                    .ToList()
            );

        public async Task<ServiceResult<List<StudentDetailsDto>>> GetStudentsAsync(
            CancellationToken cancellationToken = default)
        {
            var students = await _context.Students
                .AsNoTracking()
                .OrderBy(s => s.ID)
                .Select(ProjectToDto(_context))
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
                .Select(ProjectToDto(_context))
                .FirstOrDefaultAsync(cancellationToken);

            if (student == null)
            {
                return Fail<StudentDetailsDto>(ErrorType.NotFound, "Student not found.");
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
                .Select(ProjectToDto(_context))
                .FirstOrDefaultAsync(cancellationToken);

            if (student == null)
            {
                return Fail<StudentDetailsDto>(ErrorType.NotFound, "Student not found.");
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
                return Fail<StudentDetailsDto>(ErrorType.NotFound, "Person not found.");
            }

            var existingStudent = await _context.Students
                .AnyAsync(s => s.PersonID == request.PersonId, cancellationToken);

            if (existingStudent)
            {
                return Fail<StudentDetailsDto>(ErrorType.Conflict, "This person is already a student.");
            }

            // A person can't be both a Student and an Instructor - without this check,
            // nothing stopped an Instructor's Person record from also being turned into
            // a Student (the mirror image of the same gap fixed in
            // InstructorService.CreateInstructorAsync).
            var existingInstructor = await _context.Instructors
                .AnyAsync(i => i.PersonID == request.PersonId, cancellationToken);

            if (existingInstructor)
            {
                return Fail<StudentDetailsDto>(ErrorType.Conflict, "This person is already an instructor and cannot also be a student.");
            }

            var department = await _context.Departments
                .FirstOrDefaultAsync(d => d.ID == request.DepartmentId, cancellationToken);

            if (department == null)
            {
                return Fail<StudentDetailsDto>(ErrorType.NotFound, "Department not found.");
            }

            int enrollmentYear = request.AdmissionDate.Year;
            int sequence = await _sequenceService.GetNextSequenceAsync(enrollmentYear, cancellationToken);
            string studentNumber = StudentNumberHelper.GenerateStudentNumber(enrollmentYear, department.ID, sequence);

            var student = new Student
            {
                StudentNumber = studentNumber,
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
                return Fail<StudentDetailsDto>(ErrorType.Conflict, "Could not create student due to a data conflict.");
            }

            var createdStudentDto = await _context.Students
                .AsNoTracking()
                .Where(s => s.ID == student.ID)
                .Select(ProjectToDto(_context))
                .FirstAsync(cancellationToken);

            return new ServiceResult<StudentDetailsDto>
            {
                Success = true,
                Data = createdStudentDto
            };
        }

        public async Task<ServiceResult<StudentDetailsDto>> UpdateStudentAsync(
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
                return Fail<StudentDetailsDto>(ErrorType.NotFound, "Student not found.");
            }

            if (request.AdmissionDate.HasValue)
                student.AdmissionDate = request.AdmissionDate.Value;

            if (request.DepartmentID.HasValue)
            {
                var department = await _context.Departments
                    .FirstOrDefaultAsync(d => d.ID == request.DepartmentID.Value, cancellationToken);

                if (department == null)
                {
                    return Fail<StudentDetailsDto>(ErrorType.NotFound, "Department not found.");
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
                return Fail<StudentDetailsDto>(ErrorType.Conflict, "This student was modified by someone else. Please reload and try again.");
            }
            catch (DbUpdateException)
            {
                return Fail<StudentDetailsDto>(ErrorType.Conflict, "Could not update student due to a data conflict.");
            }

            var updatedStudentDto = await _context.Students
                .AsNoTracking()
                .Where(s => s.ID == student.ID)
                .Select(ProjectToDto(_context))
                .FirstAsync(cancellationToken);

            return new ServiceResult<StudentDetailsDto>
            {
                Success = true,
                Data = updatedStudentDto
            };
        }

        public async Task<ServiceResult<StudentDetailsDto>> DeleteStudentAsync(
            int studentId,
            CancellationToken cancellationToken = default)
        {
            var studentDto = await _context.Students
                .AsNoTracking()
                .Where(s => s.ID == studentId)
                .Select(ProjectToDto(_context))
                .FirstOrDefaultAsync(cancellationToken);

            if (studentDto == null)
            {
                return Fail<StudentDetailsDto>(ErrorType.NotFound, "Student not found.");
            }

            var student = await _context.Students.FindAsync(new object[] { studentId }, cancellationToken);
            if (student != null)
            {
                _context.Students.Remove(student);
            }

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail<StudentDetailsDto>(ErrorType.Conflict, "Cannot delete this student because related records still reference them.");
            }

            return new ServiceResult<StudentDetailsDto>
            {
                Success = true,
                Data = studentDto
            };
        }

        private static ServiceResult<T> Fail<T>(ErrorType errorType, string? message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };
    }
}
