using Microsoft.EntityFrameworkCore;
using System.Linq.Expressions;
using TAUPortal.Data;
using TAUPortal.Dtos;
using TAUPortal.Dtos.Course;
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
                i.PersonID,
                i.Person.FirstName,
                i.Person.LastName,
                i.Person.FatherName,
                i.Person.User != null ? i.Person.User.UniversityEmail : null,
                i.Person.Phone,
                i.Person.BirthDate,
                i.Department.DepartmentName,
                i.DepartmentID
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
                return Fail<InstructorDetailsDto>(ErrorType.NotFound, "Instructor not found.");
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
                return Fail<InstructorDetailsDto>(ErrorType.NotFound, "Instructor not found.");
            }

            return new ServiceResult<InstructorDetailsDto>
            {
                Success = true,
                Data = instructor
            };
        }

        public async Task<ServiceResult<List<SectionDetailsDto>>> GetMySectionsAsync(
            int personId,
            CancellationToken cancellationToken = default)
        {
            var isInstructor = await _context.Instructors
                .AnyAsync(i => i.PersonID == personId, cancellationToken);

            if (!isInstructor)
            {
                return Fail<List<SectionDetailsDto>>(ErrorType.NotFound, "Instructor not found.");
            }

            var sections = await _context.Sections
                .AsNoTracking()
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
                    s.Enrollments.Count()))
                .ToListAsync(cancellationToken);

            return new ServiceResult<List<SectionDetailsDto>>
            {
                Success = true,
                Data = sections
            };
        }

        public async Task<ServiceResult<List<StudentDetailsDto>>> GetMySectionStudentsAsync(
            int personId,
            int sectionId,
            CancellationToken cancellationToken = default)
        {
            var section = await _context.Sections
                .Include(s => s.Staff)
                .FirstOrDefaultAsync(s => s.ID == sectionId, cancellationToken);

            if (section == null)
            {
                return Fail<List<StudentDetailsDto>>(ErrorType.NotFound, "Section not found.");
            }

            var isInstructor = section.Staff.Any(ss =>
                ss.PersonID == personId &&
                ss.Role == SectionRole.Instructor);

            if (!isInstructor)
            {
                return Fail<List<StudentDetailsDto>>(ErrorType.Forbidden, "You are not authorized to access this section.");
            }

            var students = await _context.Enrollments
                .AsNoTracking()
                .Where(e => e.SectionID == sectionId)
                .Select(e => new StudentDetailsDto(
                    e.Student.ID,
                    e.Student.StudentNumber,
                    e.Student.Person.FirstName,
                    e.Student.Person.LastName,
                    e.Student.Person.FatherName,
                    e.Student.Person.User != null ? e.Student.Person.User.UniversityEmail : null,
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
                    e.Student.Person.Gender,
                    _context.Semesters.Where(sem => sem.IsActive).Select(sem => sem.Name).FirstOrDefault(),
                    e.Student.PersonID,
                    e.Student.Enrollments
                        .Where(se => se.Status == EnrollmentStatus.Enrolled)
                        .Select(se => new StudentEnrolledSectionDto(se.Section.ID, se.Section.Course.CourseCode, se.Section.SectionCode))
                        .ToList()))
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
                return Fail<InstructorDetailsDto>(ErrorType.NotFound, "Person not found.");
            }

            var department = await _context.Departments
                .FirstOrDefaultAsync(d => d.ID == request.DepartmentId, cancellationToken);

            if (department == null)
            {
                return Fail<InstructorDetailsDto>(ErrorType.NotFound, "Department not found.");
            }

            var existingInstructor = await _context.Instructors
                .AnyAsync(i => i.PersonID == request.PersonId, cancellationToken);

            if (existingInstructor)
            {
                return Fail<InstructorDetailsDto>(ErrorType.Conflict, "This person is already an instructor.");
            }

            // A person can't be both a Student and an Instructor - without this check,
            // any Student's Person record could be turned into an Instructor here (and
            // from there, staffed onto sections as teaching staff), since nothing
            // downstream re-checks whether they were already enrolled as a student.
            var existingStudent = await _context.Students
                .AnyAsync(s => s.PersonID == request.PersonId, cancellationToken);

            if (existingStudent)
            {
                return Fail<InstructorDetailsDto>(ErrorType.Conflict, "This person is already a student and cannot also be an instructor.");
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
                return Fail<InstructorDetailsDto>(ErrorType.Conflict, "Could not create instructor due to a data conflict.");
            }

            return new ServiceResult<InstructorDetailsDto>
            {
                Success = true,
                Data = new InstructorDetailsDto(
                    instructor.ID,
                    instructor.PersonID,
                    person.FirstName,
                    person.LastName,
                    person.FatherName,
                    person.User?.UniversityEmail,
                    person.Phone,
                    person.BirthDate,
                    department.DepartmentName,
                    department.ID)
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
                return Fail<InstructorDetailsDto>(ErrorType.NotFound, "Instructor not found.");
            }

            var department = await _context.Departments
                .FirstOrDefaultAsync(d => d.ID == request.DepartmentId, cancellationToken);

            if (department == null)
            {
                return Fail<InstructorDetailsDto>(ErrorType.NotFound, "Department not found.");
            }

            instructor.DepartmentID = request.DepartmentId;
            instructor.Department = department;

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return Fail<InstructorDetailsDto>(ErrorType.Conflict, "This instructor was modified by someone else. Please reload and try again.");
            }
            catch (DbUpdateException)
            {
                return Fail<InstructorDetailsDto>(ErrorType.Conflict, "Could not update instructor due to a data conflict.");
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
                return Fail<InstructorDetailsDto>(ErrorType.NotFound, "Instructor not found.");
            }

            var instructorDetails = ToDto(instructor);

            _context.Instructors.Remove(instructor);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail<InstructorDetailsDto>(ErrorType.Conflict, "Cannot delete this instructor because related records still reference them.");
            }

            return new ServiceResult<InstructorDetailsDto>
            {
                Success = true,
                Data = instructorDetails
            };
        }

        // --- Department Head: managed-department scope ---

        private async Task<ServiceResult<int>> ResolveManagedDepartmentIdAsync(
            int personId,
            CancellationToken cancellationToken)
        {
            var instructorId = await _context.Instructors
                .AsNoTracking()
                .Where(i => i.PersonID == personId)
                .Select(i => (int?)i.ID)
                .FirstOrDefaultAsync(cancellationToken);

            if (instructorId == null)
            {
                return Fail<int>(ErrorType.Forbidden, "You are not registered as an instructor.");
            }

            var departmentId = await _context.Departments
                .AsNoTracking()
                .Where(d => d.DepartmentHeadID == instructorId)
                .Select(d => (int?)d.ID)
                .FirstOrDefaultAsync(cancellationToken);

            if (departmentId == null)
            {
                return Fail<int>(ErrorType.Forbidden, "You do not head a department.");
            }

            return new ServiceResult<int>
            {
                Success = true,
                Data = departmentId.Value
            };
        }

        public async Task<ServiceResult<List<CourseDetailsDto>>> GetMyManagedDepartmentCoursesAsync(
            int personId,
            CancellationToken cancellationToken = default)
        {
            var departmentResult = await ResolveManagedDepartmentIdAsync(personId, cancellationToken);

            if (!departmentResult.Success)
            {
                return Fail<List<CourseDetailsDto>>(departmentResult.ErrorType, departmentResult.ErrorMessage);
            }

            var courses = await _context.Courses
                .AsNoTracking()
                .Where(c => c.DepartmentID == departmentResult.Data)
                .Select(c => new CourseDetailsDto(
                    c.ID,
                    c.CourseName,
                    c.CourseCode,
                    c.DepartmentID,
                    c.Department.DepartmentName,
                    c.TAUCredits,
                    c.ECTSCredits))
                .ToListAsync(cancellationToken);

            return new ServiceResult<List<CourseDetailsDto>>
            {
                Success = true,
                Data = courses
            };
        }

        public async Task<ServiceResult<List<SectionDetailsDto>>> GetMyManagedDepartmentSectionsAsync(
            int personId,
            CancellationToken cancellationToken = default)
        {
            var departmentResult = await ResolveManagedDepartmentIdAsync(personId, cancellationToken);

            if (!departmentResult.Success)
            {
                return Fail<List<SectionDetailsDto>>(departmentResult.ErrorType, departmentResult.ErrorMessage);
            }

            var sections = await _context.Sections
                .AsNoTracking()
                .Where(s => s.Course.DepartmentID == departmentResult.Data)
                .Select(s => new SectionDetailsDto(
                    s.ID,
                    s.SectionCode,
                    s.Course.CourseCode,
                    s.Course.CourseName,
                    s.Semester.Name,
                    s.Capacity,
                    s.Enrollments.Count()))
                .ToListAsync(cancellationToken);

            return new ServiceResult<List<SectionDetailsDto>>
            {
                Success = true,
                Data = sections
            };
        }

        public async Task<ServiceResult<List<InstructorDetailsDto>>> GetMyManagedDepartmentInstructorsAsync(
            int personId,
            CancellationToken cancellationToken = default)
        {
            var departmentResult = await ResolveManagedDepartmentIdAsync(personId, cancellationToken);

            if (!departmentResult.Success)
            {
                return Fail<List<InstructorDetailsDto>>(departmentResult.ErrorType, departmentResult.ErrorMessage);
            }

            var instructors = await _context.Instructors
                .AsNoTracking()
                .Where(i => i.DepartmentID == departmentResult.Data)
                .OrderBy(i => i.ID)
                .Select(ProjectToDto)
                .ToListAsync(cancellationToken);

            return new ServiceResult<List<InstructorDetailsDto>>
            {
                Success = true,
                Data = instructors
            };
        }

        public async Task<ServiceResult<List<StudentDetailsDto>>> GetMyManagedDepartmentStudentsAsync(
            int personId,
            CancellationToken cancellationToken = default)
        {
            var departmentResult = await ResolveManagedDepartmentIdAsync(personId, cancellationToken);

            if (!departmentResult.Success)
            {
                return Fail<List<StudentDetailsDto>>(departmentResult.ErrorType, departmentResult.ErrorMessage);
            }

            var students = await _context.Students
                .AsNoTracking()
                .Where(s => s.DepartmentID == departmentResult.Data)
                .Select(s => new StudentDetailsDto(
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
                    _context.Semesters.Where(sem => sem.IsActive).Select(sem => sem.Name).FirstOrDefault(),
                    s.PersonID,
                    // CHANGED: this is the endpoint StudentManagementC.jsx actually calls -
                    // without this, "Enrolled Sections" had nothing to read from the wire
                    // no matter what the frontend did with it.
                    s.Enrollments
                        .Where(e => e.Status == EnrollmentStatus.Enrolled)
                        .Select(e => new StudentEnrolledSectionDto(e.Section.ID, e.Section.Course.CourseCode, e.Section.SectionCode))
                        .ToList()))
                .ToListAsync(cancellationToken);

            return new ServiceResult<List<StudentDetailsDto>>
            {
                Success = true,
                Data = students
            };
        }

        private static ServiceResult<T> Fail<T>(ErrorType errorType, string? message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };

    }
}