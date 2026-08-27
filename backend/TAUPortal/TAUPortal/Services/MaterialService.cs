using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Material;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    // Course-level supplementary materials (syllabus links, lecture notes, etc.), scoped to a
    // Section. Distinct from AssignmentMaterial, which hangs off a specific Assignment.
    public class MaterialService : IMaterialService
    {
        private readonly TAUPortalDbContext _context;
        private readonly IAuditLogService _auditLogService;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public MaterialService(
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

        public async Task<ServiceResult<List<CourseMaterialDto>>> GetForSectionAsync(
            int sectionId,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var sectionExists = await _context.Sections.AnyAsync(s => s.ID == sectionId, cancellationToken);
            if (!sectionExists)
                return Fail<List<CourseMaterialDto>>(ErrorType.NotFound, "Section not found.");

            // Anyone with a real relationship to the section (staff or enrolled student) can
            // view its materials - the same access shape already used for assessments.
            var authorized = caller.IsAdmin ||
                await AccessGuard.IsSectionStaffAsync(_context, caller.PersonId, sectionId, cancellationToken) ||
                await AccessGuard.IsEnrolledInSectionAsync(_context, caller.PersonId, sectionId, cancellationToken);

            if (!authorized)
                return Fail<List<CourseMaterialDto>>(ErrorType.Forbidden, "You do not have access to this section's materials.");

            var materials = await _context.CourseMaterials
                .AsNoTracking()
                .Where(m => m.SectionID == sectionId)
                .OrderByDescending(m => m.UploadedAt)
                .Select(m => new CourseMaterialDto(m.ID, m.SectionID, m.Title, m.MaterialURL, m.UploadedAt))
                .ToListAsync(cancellationToken);

            return new ServiceResult<List<CourseMaterialDto>> { Success = true, Data = materials };
        }

        public async Task<ServiceResult<CourseMaterialDto>> AddAsync(
            int sectionId,
            CourseMaterialCreateDto request,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var sectionExists = await _context.Sections.AnyAsync(s => s.ID == sectionId, cancellationToken);
            if (!sectionExists)
                return Fail<CourseMaterialDto>(ErrorType.NotFound, "Section not found.");

            var authorized = caller.IsAdmin ||
                await AccessGuard.IsSectionStaffAsync(_context, caller.PersonId, sectionId, cancellationToken);

            if (!authorized)
                return Fail<CourseMaterialDto>(ErrorType.Forbidden, "You are not assigned to this section.");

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
                AuditEventType.CourseMaterialAdded,
                _httpContextAccessor.GetUserId(),
                $"Added CourseMaterialID {material.ID} ({material.Title}) to SectionID {sectionId}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<CourseMaterialDto> { Success = true, Data = ToDto(material) };
        }

        public async Task<ServiceResult<CourseMaterialDto>> DeleteAsync(
            int materialId,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var material = await _context.CourseMaterials.FirstOrDefaultAsync(m => m.ID == materialId, cancellationToken);
            if (material == null)
                return Fail<CourseMaterialDto>(ErrorType.NotFound, "Material not found.");

            var authorized = caller.IsAdmin ||
                await AccessGuard.IsSectionStaffAsync(_context, caller.PersonId, material.SectionID, cancellationToken);

            if (!authorized)
                return Fail<CourseMaterialDto>(ErrorType.Forbidden, "You are not assigned to the section this material belongs to.");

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
                AuditEventType.CourseMaterialRemoved,
                _httpContextAccessor.GetUserId(),
                $"Removed CourseMaterialID {materialId} ({dto.Title}) from SectionID {dto.SectionId}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<CourseMaterialDto> { Success = true, Data = dto };
        }

        private static ServiceResult<T> Fail<T>(ErrorType errorType, string message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };
    }
}
