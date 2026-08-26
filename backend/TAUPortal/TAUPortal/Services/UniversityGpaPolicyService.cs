using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.University;
using TAUPortal.Dtos.UniversityGpaPolicy;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class UniversityGpaPolicyService : IUniversityGpaPolicyService
    {
        private readonly TAUPortalDbContext _context;
        private readonly IAuditLogService _auditLogService;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public UniversityGpaPolicyService(
            TAUPortalDbContext context,
            IAuditLogService auditLogService,
            IHttpContextAccessor httpContextAccessor)
        {
            _context = context;
            _auditLogService = auditLogService;
            _httpContextAccessor = httpContextAccessor;
        }

        private static UniversityGpaPolicyDetailsDto ToDto(UniversityGpaPolicy p) => new(
            p.ID, p.UniversityID, p.MinCGPA, p.MaxCGPA, p.MaxCreditsPerSemester, p.MaxRetakesPerSemester);

        public async Task<List<UniversityGpaPolicyDetailsDto>> GetGpaPoliciesAsync(CancellationToken cancellationToken = default)
        {
            return await _context.UniversityGpaPolicies
                .Select(p => new UniversityGpaPolicyDetailsDto(
                    p.ID, p.UniversityID, p.MinCGPA, p.MaxCGPA, p.MaxCreditsPerSemester, p.MaxRetakesPerSemester))
                .ToListAsync(cancellationToken);
        }

        public async Task<List<UniversityGpaPolicyDetailsDto>> GetGpaPoliciesByUniversityAsync(int universityId, CancellationToken cancellationToken = default)
        {
            return await _context.UniversityGpaPolicies
                .Where(p => p.UniversityID == universityId)
                .Select(p => new UniversityGpaPolicyDetailsDto(
                    p.ID, p.UniversityID, p.MinCGPA, p.MaxCGPA, p.MaxCreditsPerSemester, p.MaxRetakesPerSemester))
                .ToListAsync(cancellationToken);
        }

        public async Task<ServiceResult<UniversityGpaPolicyDetailsDto>> GetGpaPolicyByIdAsync(int policyId, CancellationToken cancellationToken = default)
        {
            var policy = await _context.UniversityGpaPolicies.FirstOrDefaultAsync(p => p.ID == policyId, cancellationToken);
            if (policy == null)
                return Fail(ErrorType.NotFound, "GPA policy not found.");

            return new ServiceResult<UniversityGpaPolicyDetailsDto> { Success = true, Data = ToDto(policy) };
        }

        public async Task<ServiceResult<UniversityGpaPolicyDetailsDto>> CreateGpaPolicyAsync(UniversityGpaPolicyCreateDto request, CancellationToken cancellationToken = default)
        {
            var universityExists = await _context.Universities.AnyAsync(u => u.ID == request.UniversityID, cancellationToken);
            if (!universityExists)
                return Fail(ErrorType.NotFound, "University not found.");

            if (request.MinCGPA > request.MaxCGPA)
                return Fail(ErrorType.Validation, "MinCGPA cannot be greater than MaxCGPA.");

            bool overlaps = await _context.UniversityGpaPolicies
                .AnyAsync(p => p.UniversityID == request.UniversityID
                    && request.MinCGPA <= p.MaxCGPA && request.MaxCGPA >= p.MinCGPA,
                    cancellationToken);
            if (overlaps)
                return Fail(ErrorType.Conflict, "This CGPA range overlaps an existing policy for this university.");

            var policy = new UniversityGpaPolicy
            {
                UniversityID = request.UniversityID,
                MinCGPA = request.MinCGPA,
                MaxCGPA = request.MaxCGPA,
                MaxCreditsPerSemester = request.MaxCreditsPerSemester,
                MaxRetakesPerSemester = request.MaxRetakesPerSemester
            };

            _context.UniversityGpaPolicies.Add(policy);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Could not create GPA policy due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.GpaPolicyCreated,
                _httpContextAccessor.GetUserId(),
                $"Created UniversityGpaPolicyID {policy.ID} for UniversityID {policy.UniversityID}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<UniversityGpaPolicyDetailsDto> { Success = true, Data = ToDto(policy) };
        }

        public async Task<ServiceResult<UniversityGpaPolicyDetailsDto>> UpdateGpaPolicyAsync(int policyId, UniversityGpaPolicyUpdateDto request, CancellationToken cancellationToken = default)
        {
            var policy = await _context.UniversityGpaPolicies.FirstOrDefaultAsync(p => p.ID == policyId, cancellationToken);
            if (policy == null)
                return Fail(ErrorType.NotFound, "GPA policy not found.");

            var newMin = request.MinCGPA ?? policy.MinCGPA;
            var newMax = request.MaxCGPA ?? policy.MaxCGPA;

            if (newMin > newMax)
                return Fail(ErrorType.Validation, "MinCGPA cannot be greater than MaxCGPA.");

            if (request.MinCGPA.HasValue || request.MaxCGPA.HasValue)
            {
                bool overlaps = await _context.UniversityGpaPolicies
                    .AnyAsync(p => p.ID != policyId && p.UniversityID == policy.UniversityID
                        && newMin <= p.MaxCGPA && newMax >= p.MinCGPA,
                        cancellationToken);
                if (overlaps)
                    return Fail(ErrorType.Conflict, "This CGPA range overlaps an existing policy for this university.");
            }

            policy.MinCGPA = newMin;
            policy.MaxCGPA = newMax;

            if (request.MaxCreditsPerSemester.HasValue)
                policy.MaxCreditsPerSemester = request.MaxCreditsPerSemester.Value;

            if (request.MaxRetakesPerSemester.HasValue)
                policy.MaxRetakesPerSemester = request.MaxRetakesPerSemester.Value;

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return Fail(ErrorType.Conflict, "This GPA policy was modified by someone else. Please reload and try again.");
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Could not update GPA policy due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.GpaPolicyUpdated,
                _httpContextAccessor.GetUserId(),
                $"Updated UniversityGpaPolicyID {policy.ID}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<UniversityGpaPolicyDetailsDto> { Success = true, Data = ToDto(policy) };
        }

        public async Task<ServiceResult<UniversityGpaPolicyDetailsDto>> DeleteGpaPolicyAsync(int policyId, CancellationToken cancellationToken = default)
        {
            var policy = await _context.UniversityGpaPolicies.FirstOrDefaultAsync(p => p.ID == policyId, cancellationToken);
            if (policy == null)
                return Fail(ErrorType.NotFound, "GPA policy not found.");

            var dto = ToDto(policy);
            _context.UniversityGpaPolicies.Remove(policy);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Could not delete GPA policy due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.GpaPolicyDeleted,
                _httpContextAccessor.GetUserId(),
                $"Deleted UniversityGpaPolicyID {policyId} (UniversityID {dto.UniversityID}).",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<UniversityGpaPolicyDetailsDto> { Success = true, Data = dto };
        }

        private static ServiceResult<UniversityGpaPolicyDetailsDto> Fail(ErrorType errorType, string message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };
    }
}