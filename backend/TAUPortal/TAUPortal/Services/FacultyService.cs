using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Faculty;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class FacultyService : IFacultyService
    {
        private readonly TAUPortalDbContext _context;
        private readonly IAuditLogService _auditLogService;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public FacultyService(
            TAUPortalDbContext context,
            IAuditLogService auditLogService,
            IHttpContextAccessor httpContextAccessor)
        {
            _context = context;
            _auditLogService = auditLogService;
            _httpContextAccessor = httpContextAccessor;
        }

        private static FacultyDetailsDto ToDto(Faculty f) => new(f.ID, f.Name);

        public async Task<List<FacultyDetailsDto>> GetFacultiesAsync(CancellationToken cancellationToken = default)
        {
            return await _context.Faculties
                .Select(f => new FacultyDetailsDto(f.ID, f.Name))
                .ToListAsync(cancellationToken);
        }

        public async Task<ServiceResult<FacultyDetailsDto>> GetFacultyByIdAsync(int facultyId, CancellationToken cancellationToken = default)
        {
            var faculty = await _context.Faculties.FirstOrDefaultAsync(f => f.ID == facultyId, cancellationToken);
            if (faculty == null)
                return Fail(ErrorType.NotFound, "Faculty not found.");

            return new ServiceResult<FacultyDetailsDto> { Success = true, Data = ToDto(faculty) };
        }

        public async Task<ServiceResult<FacultyDetailsDto>> CreateFacultyAsync(FacultyCreateDto request, CancellationToken cancellationToken = default)
        {
            bool duplicateName = await _context.Faculties
                .AnyAsync(f => f.Name == request.Name, cancellationToken);
            if (duplicateName)
                return Fail(ErrorType.Conflict, "A faculty with this name already exists.");

            var faculty = new Faculty { Name = request.Name };

            _context.Faculties.Add(faculty);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Could not create faculty due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.FacultyCreated,
                _httpContextAccessor.GetUserId(),
                $"Created FacultyID {faculty.ID} ({faculty.Name}).",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<FacultyDetailsDto> { Success = true, Data = ToDto(faculty) };
        }

        public async Task<ServiceResult<FacultyDetailsDto>> UpdateFacultyAsync(int facultyId, FacultyUpdateDto request, CancellationToken cancellationToken = default)
        {
            var faculty = await _context.Faculties.FirstOrDefaultAsync(f => f.ID == facultyId, cancellationToken);
            if (faculty == null)
                return Fail(ErrorType.NotFound, "Faculty not found.");

            bool duplicateName = await _context.Faculties
                .AnyAsync(f => f.ID != facultyId && f.Name == request.Name, cancellationToken);
            if (duplicateName)
                return Fail(ErrorType.Conflict, "A faculty with this name already exists.");

            faculty.Name = request.Name;

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return Fail(ErrorType.Conflict, "This faculty was modified by someone else. Please reload and try again.");
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Could not update faculty due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.FacultyUpdated,
                _httpContextAccessor.GetUserId(),
                $"Updated FacultyID {faculty.ID}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<FacultyDetailsDto> { Success = true, Data = ToDto(faculty) };
        }

        public async Task<ServiceResult<FacultyDetailsDto>> DeleteFacultyAsync(int facultyId, CancellationToken cancellationToken = default)
        {
            var faculty = await _context.Faculties.FirstOrDefaultAsync(f => f.ID == facultyId, cancellationToken);
            if (faculty == null)
                return Fail(ErrorType.NotFound, "Faculty not found.");

            var dto = ToDto(faculty);
            _context.Faculties.Remove(faculty);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Cannot delete this faculty because related records still reference it.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.FacultyDeleted,
                _httpContextAccessor.GetUserId(),
                $"Deleted FacultyID {facultyId} ({dto.Name}).",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<FacultyDetailsDto> { Success = true, Data = dto };
        }

        private static ServiceResult<FacultyDetailsDto> Fail(ErrorType errorType, string message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };
    }
}
