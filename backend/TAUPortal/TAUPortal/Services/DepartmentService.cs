using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Department;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class DepartmentService : IDepartmentService
    {
        private readonly TAUPortalDbContext _context;

        public DepartmentService(TAUPortalDbContext context)
        {
            _context = context;
        }

        public async Task<List<DepartmentDetailsDto>> GetDepartmentsAsync()
        {
            return await _context.Departments
                .Select(d => new DepartmentDetailsDto(
                    d.ID,
                    d.DepartmentName,
                    d.BelongedUni,
                    d.DepartmentHeadID,
                    d.FacultyID,
                    d.GradeSystem
                ))
                .ToListAsync();
        }

        public async Task<DepartmentDetailsDto?> GetDepartmentByIdAsync(int departmentId)
        {
            return await _context.Departments
                .Where(d => d.ID == departmentId)
                .Select(d => new DepartmentDetailsDto(
                    d.ID,
                    d.DepartmentName,
                    d.BelongedUni,
                    d.DepartmentHeadID,
                    d.FacultyID,
                    d.GradeSystem
                ))
                .FirstOrDefaultAsync();
        }

        public async Task<DepartmentDetailsDto?> CreateDepartmentAsync(
            DepartmentCreateDto request)
        {
            var faculty = await _context.Faculties
                .FirstOrDefaultAsync(f => f.ID == request.FacultyId);

            if (faculty == null)
                return null;

            if (request.DepartmentHeadId.HasValue)
            {
                var instructorExists = await _context.Instructors
                    .AnyAsync(i => i.ID == request.DepartmentHeadId.Value);

                if (!instructorExists)
                    return null;
            }

            var department = new Department
            {
                DepartmentName = request.DepartmentName,
                BelongedUni = request.BelongedUni,
                DepartmentHeadID = request.DepartmentHeadId,
                FacultyID = request.FacultyId,
                GradeSystem = request.GradeSystem
            };

            _context.Departments.Add(department);
            await _context.SaveChangesAsync();

            return new DepartmentDetailsDto(
                department.ID,
                department.DepartmentName,
                department.BelongedUni,
                department.DepartmentHeadID,
                department.FacultyID,
                department.GradeSystem
            );
        }

        public async Task<DepartmentDetailsDto?> UpdateDepartmentByIdAsync(
            int departmentId,
            DepartmentUpdateDto request)
        {
            var department = await _context.Departments
                .FirstOrDefaultAsync(d => d.ID == departmentId);

            if (department == null)
                return null;

            if (request.DepartmentName != null)
                department.DepartmentName = request.DepartmentName;

            if (request.BelongedUni != null)
                department.BelongedUni = request.BelongedUni;

            if (request.DepartmentHeadId.HasValue)
            {
                var instructorExists = await _context.Instructors
                    .AnyAsync(i => i.ID == request.DepartmentHeadId.Value);

                if (!instructorExists)
                    return null;

                department.DepartmentHeadID = request.DepartmentHeadId.Value;
            }

            if (request.FacultyId.HasValue)
            {
                var facultyExists = await _context.Faculties
                    .AnyAsync(f => f.ID == request.FacultyId.Value);

                if (!facultyExists)
                    return null;

                department.FacultyID = request.FacultyId.Value;
            }

            if (request.GradeSystem.HasValue)
                department.GradeSystem = request.GradeSystem.Value;

            await _context.SaveChangesAsync();

            return new DepartmentDetailsDto(
                department.ID,
                department.DepartmentName,
                department.BelongedUni,
                department.DepartmentHeadID,
                department.FacultyID,
                department.GradeSystem
            );
        }

        public async Task<ServiceResult<DepartmentDetailsDto>> DeleteDepartmentAsync(
            int departmentId)
        {
            var department = await _context.Departments
                .FirstOrDefaultAsync(d => d.ID == departmentId);

            if (department == null)
            {
                return new ServiceResult<DepartmentDetailsDto>
                {
                    Success = false,
                    ErrorMessage = "Department not found."
                };
            }

            var departmentDetails = new DepartmentDetailsDto(
                department.ID,
                department.DepartmentName,
                department.BelongedUni,
                department.DepartmentHeadID,
                department.FacultyID,
                department.GradeSystem
            );

            _context.Departments.Remove(department);
            await _context.SaveChangesAsync();

            return new ServiceResult<DepartmentDetailsDto>
            {
                Success = true,
                Data = departmentDetails
            };
        }
    }
}