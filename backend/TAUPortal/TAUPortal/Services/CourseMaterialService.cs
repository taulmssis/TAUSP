using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.CourseMaterial;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class CourseMaterialService : ICourseMaterialService
    {
        private readonly TAUPortalDbContext _context;
        private readonly IAuditLogService _auditLogService;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public CourseMaterialService(
            TAUPortalDbContext context,
            IAuditLogService auditLogService,
            IHttpContextAccessor httpContextAccessor)
        {
            _context = context;
            _auditLogService = auditLogService;
            _httpContextAccessor = httpContextAccessor;
        }

        private static CourseMaterialDto ToDto(CourseMaterial m) =>
            new(m.ID, m.SectionID, m.Title, m.MaterialURL, m.UploadedAt);

        public async Task<ServiceResult<List<CourseMaterialDto>>> GetBySectionIdAsync(
            int sectionId,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var sectionExists = await _context.Sections.AnyAsync(s => s.ID == sectionId, cancellationToken);
            if (!sectionExists)
            {
                return Fail<List<CourseMaterialDto>>(ErrorType.NotFound, "Section not found.");
            }

            // Materials are course content for the class, so anyone who belongs to the
            // section (staff or an enrolled student) may view them, not just staff.
            var authorized = caller.IsAdmin ||
                await AccessGuard.IsSectionStaffAsync(_context, caller.PersonId, sectionId, cancellationToken) ||
                await AccessGuard.IsEnrolledInSectionAsync(_context, caller.PersonId, sectionId, cancellationToken);

            if (!authorized)
            {
                return Fail<List<CourseMaterialDto>>(ErrorType.Forbidden, "You do not have access to this section's materials.");
            }

            var materials = await _context.CourseMaterials
                .AsNoTracking()
                .Where(m => m.SectionID == sectionId)
                .OrderByDescending(m => m.UploadedAt)
                .Select(m => new CourseMaterialDto(m.ID, m.SectionID, m.Title, m.MaterialURL, m.UploadedAt))
                .ToListAsync(cancellationToken);

            return new ServiceResult<List<CourseMaterialDto>> { Success = true, Data = materials };
        }

        public async Task<ServiceResult<CourseMaterialDto>> CreateAsync(
            int sectionId,
            CourseMaterialCreateDto request,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var sectionExists = await _context.Sections.AnyAsync(s => s.ID == sectionId, cancellationToken);
            if (!sectionExists)
            {
                return Fail<CourseMaterialDto>(ErrorType.NotFound, "Section not found.");
            }

            var authorized = caller.IsAdmin ||
                await AccessGuard.IsSectionStaffAsync(_context, caller.PersonId, sectionId, cancellationToken);

            if (!authorized)
            {
                return Fail<CourseMaterialDto>(ErrorType.Forbidden, "You are not assigned to this section.");
            }

            var material = new CourseMaterial
            {
                SectionID = sectionId,
                Title = request.Title,
                MaterialURL = request.MaterialUrl,
                UploadedAt = DateTime.UtcNow
            };

            _context.CourseMaterials.Add(material);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail<CourseMaterialDto>(ErrorType.Conflict, "Could not save this material due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.CourseMaterialCreated,
                _httpContextAccessor.GetUserId(),
                $"Created CourseMaterialID {material.ID} ('{material.Title}') for SectionID {sectionId}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<CourseMaterialDto> { Success = true, Data = ToDto(material) };
        }

        public async Task<ServiceResult<CourseMaterialDto>> DeleteAsync(
            int materialId,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var material = await _context.CourseMaterials
                .FirstOrDefaultAsync(m => m.ID == materialId, cancellationToken);

            if (material is null)
            {
                return Fail<CourseMaterialDto>(ErrorType.NotFound, "Material not found.");
            }

            var authorized = caller.IsAdmin ||
                await AccessGuard.IsSectionStaffAsync(_context, caller.PersonId, material.SectionID, cancellationToken);

            if (!authorized)
            {
                return Fail<CourseMaterialDto>(ErrorType.Forbidden, "You are not assigned to this section.");
            }

            var dto = ToDto(material);
            _context.CourseMaterials.Remove(material);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail<CourseMaterialDto>(ErrorType.Conflict, "Could not delete this material due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.CourseMaterialDeleted,
                _httpContextAccessor.GetUserId(),
                $"Deleted CourseMaterialID {materialId} ('{dto.Title}').",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<CourseMaterialDto> { Success = true, Data = dto };
        }

        private static ServiceResult<T> Fail<T>(ErrorType errorType, string message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };
    }
}
