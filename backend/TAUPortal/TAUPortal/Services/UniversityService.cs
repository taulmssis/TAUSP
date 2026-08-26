using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.University;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class UniversityService : IUniversityService
    {
        private readonly TAUPortalDbContext _context;
        private readonly IAuditLogService _auditLogService;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public UniversityService(
            TAUPortalDbContext context,
            IAuditLogService auditLogService,
            IHttpContextAccessor httpContextAccessor)
        {
            _context = context;
            _auditLogService = auditLogService;
            _httpContextAccessor = httpContextAccessor;
        }

        private static UniversityDetailsDto ToDto(University u) => new(
            u.ID, u.Name, u.MaxCreditsPerSemester, u.MaxRetakesPerSemester, u.MaxRetakes);

        public async Task<List<UniversityDetailsDto>> GetUniversitiesAsync(CancellationToken cancellationToken = default)
        {
            return await _context.Universities
                .Select(u => new UniversityDetailsDto(
                    u.ID, u.Name, u.MaxCreditsPerSemester, u.MaxRetakesPerSemester, u.MaxRetakes))
                .ToListAsync(cancellationToken);
        }

        public async Task<ServiceResult<UniversityDetailsDto>> GetUniversityByIdAsync(int universityId, CancellationToken cancellationToken = default)
        {
            var university = await _context.Universities.FirstOrDefaultAsync(u => u.ID == universityId, cancellationToken);
            if (university == null)
                return Fail(ErrorType.NotFound, "University not found.");

            return new ServiceResult<UniversityDetailsDto> { Success = true, Data = ToDto(university) };
        }

        public async Task<ServiceResult<UniversityDetailsDto>> CreateUniversityAsync(UniversityCreateDto request, CancellationToken cancellationToken = default)
        {
            bool duplicateName = await _context.Universities
                .AnyAsync(u => u.Name == request.Name, cancellationToken);
            if (duplicateName)
                return Fail(ErrorType.Conflict, "A university with this name already exists.");

            var university = new University
            {
                Name = request.Name,
                MaxCreditsPerSemester = request.MaxCreditsPerSemester,
                MaxRetakesPerSemester = request.MaxRetakesPerSemester,
                MaxRetakes = request.MaxRetakes
            };

            _context.Universities.Add(university);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Could not create university due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.UniversityCreated,
                _httpContextAccessor.GetUserId(),
                $"Created UniversityID {university.ID} ({university.Name}).",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<UniversityDetailsDto> { Success = true, Data = ToDto(university) };
        }

        public async Task<ServiceResult<UniversityDetailsDto>> UpdateUniversityAsync(int universityId, UniversityUpdateDto request, CancellationToken cancellationToken = default)
        {
            var university = await _context.Universities.FirstOrDefaultAsync(u => u.ID == universityId, cancellationToken);
            if (university == null)
                return Fail(ErrorType.NotFound, "University not found.");

            if (request.Name != null)
            {
                bool duplicateName = await _context.Universities
                    .AnyAsync(u => u.ID != universityId && u.Name == request.Name, cancellationToken);
                if (duplicateName)
                    return Fail(ErrorType.Conflict, "A university with this name already exists.");

                university.Name = request.Name;
            }

            if (request.MaxCreditsPerSemester.HasValue)
                university.MaxCreditsPerSemester = request.MaxCreditsPerSemester.Value;

            if (request.MaxRetakesPerSemester.HasValue)
                university.MaxRetakesPerSemester = request.MaxRetakesPerSemester.Value;

            if (request.MaxRetakes.HasValue)
                university.MaxRetakes = request.MaxRetakes.Value;

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return Fail(ErrorType.Conflict, "This university was modified by someone else. Please reload and try again.");
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Could not update university due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.UniversityUpdated,
                _httpContextAccessor.GetUserId(),
                $"Updated UniversityID {university.ID}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<UniversityDetailsDto> { Success = true, Data = ToDto(university) };
        }

        public async Task<ServiceResult<UniversityDetailsDto>> DeleteUniversityAsync(int universityId, CancellationToken cancellationToken = default)
        {
            var university = await _context.Universities.FirstOrDefaultAsync(u => u.ID == universityId, cancellationToken);
            if (university == null)
                return Fail(ErrorType.NotFound, "University not found.");

            var dto = ToDto(university);
            _context.Universities.Remove(university);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Cannot delete this university because related records (departments, GPA policies) still reference it.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.UniversityDeleted,
                _httpContextAccessor.GetUserId(),
                $"Deleted UniversityID {universityId} ({dto.Name}).",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<UniversityDetailsDto> { Success = true, Data = dto };
        }

        private static ServiceResult<UniversityDetailsDto> Fail(ErrorType errorType, string message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };
    }
}