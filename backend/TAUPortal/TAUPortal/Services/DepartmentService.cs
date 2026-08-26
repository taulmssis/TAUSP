using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Department;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class DepartmentService : IDepartmentService
    {
        private readonly TAUPortalDbContext _context;
        private readonly IAuditLogService _auditLogService;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public DepartmentService(
            TAUPortalDbContext context,
            IAuditLogService auditLogService,
            IHttpContextAccessor httpContextAccessor)
        {
            _context = context;
            _auditLogService = auditLogService;
            _httpContextAccessor = httpContextAccessor;
        }

        private static DepartmentDetailsDto ToDto(Department d) => new(
            d.ID, d.DepartmentName, d.BelongedUni, d.DepartmentHeadID, d.FacultyID, d.GradeSystem);

        public async Task<List<DepartmentDetailsDto>> GetDepartmentsAsync(CancellationToken cancellationToken = default)
        {
            return await _context.Departments
                .Select(d => new DepartmentDetailsDto(
                    d.ID, d.DepartmentName, d.BelongedUni, d.DepartmentHeadID, d.FacultyID, d.GradeSystem))
                .ToListAsync(cancellationToken);
        }

        public async Task<ServiceResult<DepartmentDetailsDto>> GetDepartmentByIdAsync(int departmentId, CancellationToken cancellationToken = default)
        {
            var department = await _context.Departments.FirstOrDefaultAsync(d => d.ID == departmentId, cancellationToken);
            if (department == null)
                return Fail(ErrorType.NotFound, "Department not found.");

            return new ServiceResult<DepartmentDetailsDto> { Success = true, Data = ToDto(department) };
        }

        public async Task<ServiceResult<DepartmentDetailsDto>> CreateDepartmentAsync(DepartmentCreateDto request, CancellationToken cancellationToken = default)
        {
            var university = await _context.Universities.FirstOrDefaultAsync(u => u.ID == request.UniversityID, cancellationToken);
            if (university == null)
                return Fail(ErrorType.NotFound, "University not found.");

            var faculty = await _context.Faculties.FirstOrDefaultAsync(f => f.ID == request.FacultyId, cancellationToken);
            if (faculty == null)
                return Fail(ErrorType.NotFound, "Faculty not found.");

            if (request.DepartmentHeadId.HasValue)
            {
                var instructorExists = await _context.Instructors
                    .AnyAsync(i => i.ID == request.DepartmentHeadId.Value, cancellationToken);
                if (!instructorExists)
                    return Fail(ErrorType.NotFound, "Department head (instructor) not found.");
            }

            bool duplicateName = await _context.Departments
                .AnyAsync(d => d.DepartmentName == request.DepartmentName, cancellationToken);
            if (duplicateName)
                return Fail(ErrorType.Conflict, "A department with this name already exists.");

            var department = new Department
            {
                DepartmentName = request.DepartmentName,
                BelongedUni = request.BelongedUni,
                UniversityID = request.UniversityID,
                DepartmentHeadID = request.DepartmentHeadId,
                FacultyID = request.FacultyId,
                GradeSystem = request.GradeSystem
            };

            _context.Departments.Add(department);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Could not create department due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.DepartmentCreated,
                _httpContextAccessor.GetUserId(),
                $"Created DepartmentID {department.ID} ({department.DepartmentName}).",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<DepartmentDetailsDto> { Success = true, Data = ToDto(department) };
        }

        public async Task<ServiceResult<DepartmentDetailsDto>> UpdateDepartmentAsync(int departmentId, DepartmentUpdateDto request, CancellationToken cancellationToken = default)
        {
            var department = await _context.Departments.FirstOrDefaultAsync(d => d.ID == departmentId, cancellationToken);
            if (department == null)
                return Fail(ErrorType.NotFound, "Department not found.");

            if (request.DepartmentName != null)
            {
                bool duplicateName = await _context.Departments
                    .AnyAsync(d => d.ID != departmentId && d.DepartmentName == request.DepartmentName, cancellationToken);
                if (duplicateName)
                    return Fail(ErrorType.Conflict, "A department with this name already exists.");

                department.DepartmentName = request.DepartmentName;
            }

            if (request.BelongedUni != null)
                department.BelongedUni = request.BelongedUni;

            if (request.UniversityID.HasValue)
            {
                var universityExists = await _context.Universities
                    .AnyAsync(u => u.ID == request.UniversityID.Value, cancellationToken);
                if (!universityExists)
                    return Fail(ErrorType.NotFound, "University not found.");

                department.UniversityID = request.UniversityID.Value;
            }

            if (request.DepartmentHeadId.HasValue)
            {
                var instructorExists = await _context.Instructors
                    .AnyAsync(i => i.ID == request.DepartmentHeadId.Value, cancellationToken);
                if (!instructorExists)
                    return Fail(ErrorType.NotFound, "Department head (instructor) not found.");

                department.DepartmentHeadID = request.DepartmentHeadId.Value;
            }

            if (request.FacultyId.HasValue)
            {
                var facultyExists = await _context.Faculties
                    .AnyAsync(f => f.ID == request.FacultyId.Value, cancellationToken);
                if (!facultyExists)
                    return Fail(ErrorType.NotFound, "Faculty not found.");

                department.FacultyID = request.FacultyId.Value;
            }

            if (request.GradeSystem.HasValue)
                department.GradeSystem = request.GradeSystem.Value;

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return Fail(ErrorType.Conflict, "This department was modified by someone else. Please reload and try again.");
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Could not update department due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.DepartmentUpdated,
                _httpContextAccessor.GetUserId(),
                $"Updated DepartmentID {department.ID}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<DepartmentDetailsDto> { Success = true, Data = ToDto(department) };
        }

        public async Task<ServiceResult<DepartmentDetailsDto>> DeleteDepartmentAsync(int departmentId, CancellationToken cancellationToken = default)
        {
            var department = await _context.Departments.FirstOrDefaultAsync(d => d.ID == departmentId, cancellationToken);
            if (department == null)
                return Fail(ErrorType.NotFound, "Department not found.");

            var dto = ToDto(department);
            _context.Departments.Remove(department);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Cannot delete this department because related records still reference it.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.DepartmentDeleted,
                _httpContextAccessor.GetUserId(),
                $"Deleted DepartmentID {departmentId} ({dto.DepartmentName}).",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<DepartmentDetailsDto> { Success = true, Data = dto };
        }

        private static ServiceResult<DepartmentDetailsDto> Fail(ErrorType errorType, string message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };
    }
}
