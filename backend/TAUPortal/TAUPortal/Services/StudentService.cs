using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Student;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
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

        public async Task<List<StudentDetailsDto>> GetStudentsAsync()
        {
            return await _context.Students.Select(s => new StudentDetailsDto(
                s.ID,
                s.Person.FirstName,
                s.Person.LastName,
                s.Person.FatherName,
                s.Person.Phone,
                s.Person.BirthDate,
                s.AdmissionDate,
                s.Residency,
                s.Department.DepartmentName,
                s.CurrentCGPA)).ToListAsync();
        }

        public async Task<StudentDetailsDto?> GetStudentByIdAsync(int studentId)
        {
            /* var student = await _context.Students.Include(s => s.Person).Include(s => s.Department).FirstOrDefaultAsync(s => s.ID == studentId);

            if (student == null) 
                return null;

            return new StudentDetailsDto(
                student.ID,
                student.Person.FirstName,
                student.Person.LastName,
                student.Person.FatherName,
                student.Person.Phone,
                student.Person.BirthDate,
                student.AdmissionDate,
                student.Residency,
                student.Department.DepartmentName,
                student.CurrentCGPA);
        }*/

            return await _context.Students
            .Where(s => s.ID == studentId)
                .Select(s => new StudentDetailsDto(
                    s.ID,
                    s.Person.FirstName,
                    s.Person.LastName,
                    s.Person.FatherName,
                    s.Person.Phone,
                    s.Person.BirthDate,
                    s.AdmissionDate,
                    s.Residency,
                    s.Department.DepartmentName,
                    s.CurrentCGPA))
                .FirstOrDefaultAsync();
        }

        public async Task<StudentDetailsDto?> CreateStudentAsync(StudentCreateDto request)
        {
            var person = await _context.People.FirstOrDefaultAsync(p => p.ID == request.PersonId);

            if (person == null)
                return null;

            var department = await _context.Departments
                .FirstOrDefaultAsync(d => d.ID == request.DepartmentId);

            if (department == null)
                return null;

            var student = new Student
            {
                PersonID = request.PersonId,
                AdmissionDate = request.AdmissionDate,
                DepartmentID = request.DepartmentId,
                Residency = request.Residency,
                CurrentCGPA = request.CurrentCGPA
            };

            _context.Students.Add(student);
            await _context.SaveChangesAsync();

            return new StudentDetailsDto(
                student.ID,
                person.FirstName,
                person.LastName,
                person.FatherName,
                person.Phone,
                person.BirthDate,
                student.AdmissionDate,
                student.Residency,
                department.DepartmentName,
                student.CurrentCGPA);
        }
        public async Task<StudentDetailsDto?> UpdateStudentByIdAsync(int studentId,StudentUpdateDto request)
        {
            var student = await _context.Students.Include(s => s.Person).Include(s => s.Department).FirstOrDefaultAsync(s => s.ID == studentId);

            if (student == null)
                return null;

            if (request.AdmissionDate.HasValue)
                student.AdmissionDate = request.AdmissionDate.Value;

            if (request.DepartmentID.HasValue)
            {
                var department = await _context.Departments
                    .FirstOrDefaultAsync(d => d.ID == request.DepartmentID.Value);

                if (department == null)
                    return null;

                student.DepartmentID = request.DepartmentID.Value;
                student.Department = department;
            }

            if (request.Residency != null)
                student.Residency = request.Residency;

            if (request.CurrentCGPA.HasValue)
                student.CurrentCGPA = request.CurrentCGPA.Value;

            await _context.SaveChangesAsync();

            return new StudentDetailsDto(
                student.ID,
                student.Person.FirstName,
                student.Person.LastName,
                student.Person.FatherName,
                student.Person.Phone,
                student.Person.BirthDate,
                student.AdmissionDate,
                student.Residency,
                student.Department.DepartmentName,
                student.CurrentCGPA);
        }
        public async Task<ServiceResult<StudentDetailsDto>> DeleteStudentAsync(int studentId)
        {
            var student = await _context.Students.Include(s => s.Person).Include(s => s.Department).FirstOrDefaultAsync(s => s.ID == studentId);

            if(student == null)
            {
                return new ServiceResult<StudentDetailsDto>
                {
                    Success = false,
                    ErrorMessage = "Student not found."
                };
            }

            var studentDetails = new StudentDetailsDto(
                student.ID,
                student.Person.FirstName,
                student.Person.LastName,
                student.Person.FatherName,
                student.Person.Phone,
                student.Person.BirthDate,
                student.AdmissionDate,
                student.Residency,
                student.Department.DepartmentName,
                student.CurrentCGPA);

            _context.Students.Remove(student);
            await _context.SaveChangesAsync();

            return new ServiceResult<StudentDetailsDto>
            {
                Success = true,
                Data = studentDetails
            };
        }
    }
    
}
