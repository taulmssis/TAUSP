using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Grading;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class AssessmentResultService : IAssessmentResultService
    {
        private readonly TAUPortalDbContext _db;
        private readonly IAuditLogService _auditLogService;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public AssessmentResultService(
            TAUPortalDbContext db,
            IAuditLogService auditLogService,
            IHttpContextAccessor httpContextAccessor)
        {
            _db = db;
            _auditLogService = auditLogService;
            _httpContextAccessor = httpContextAccessor;
        }

        public async Task<ServiceResult<AssessmentResultDetailsDto>> UpsertAsync(
            int assessmentId,
            AssessmentResultUpsertDto dto,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var sectionId = await AccessGuard.GetAssessmentSectionIdAsync(_db, assessmentId, cancellationToken);
            if (sectionId is null)
            {
                return Fail<AssessmentResultDetailsDto>(ErrorType.NotFound, "Assessment not found.");
            }

            // Being teaching staff somewhere is not enough - the caller must staff the
            // section this assessment belongs to.
            var authorized = await AuthorizeSectionAsync(caller, sectionId.Value, cancellationToken);
            if (!authorized)
            {
                return Fail<AssessmentResultDetailsDto>(
                    ErrorType.Forbidden,
                    "You are not assigned to the section this assessment belongs to.");
            }

            if (dto.Score < 0 || dto.Score > 100)
            {
                return Fail<AssessmentResultDetailsDto>(ErrorType.Validation, "Score must be between 0 and 100.");
            }

            // The enrollment must belong to the same section as the assessment, otherwise a
            // score could be attached to a student who never sat it.
            var enrollmentSectionId = await AccessGuard.GetEnrollmentSectionIdAsync(_db, dto.EnrollmentId, cancellationToken);
            if (enrollmentSectionId is null)
            {
                return Fail<AssessmentResultDetailsDto>(ErrorType.NotFound, "Enrollment not found.");
            }

            if (enrollmentSectionId.Value != sectionId.Value)
            {
                return Fail<AssessmentResultDetailsDto>(
                    ErrorType.Validation,
                    "This enrollment does not belong to the same section as this assessment.");
            }

            var result = await _db.AssessmentResults
                .FirstOrDefaultAsync(
                    r => r.AssessmentID == assessmentId && r.EnrollmentID == dto.EnrollmentId,
                    cancellationToken);

            if (result is null)
            {
                result = new AssessmentResult
                {
                    AssessmentID = assessmentId,
                    EnrollmentID = dto.EnrollmentId,
                    Score = dto.Score
                };
                _db.AssessmentResults.Add(result);
            }
            else
            {
                result.Score = dto.Score;
            }

            // The existing-result lookup above isn't atomic with this save, so two graders
            // scoring the same student at once can collide; report that as a Conflict
            // instead of letting it surface as an unhandled exception.
            try
            {
                await _db.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return Fail<AssessmentResultDetailsDto>(
                    ErrorType.Conflict,
                    "This result was modified by someone else. Please reload and try again.");
            }
            catch (DbUpdateException)
            {
                return Fail<AssessmentResultDetailsDto>(
                    ErrorType.Conflict,
                    "Could not save this result due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.AssessmentResultUpserted,
                _httpContextAccessor.GetUserId(),
                $"Set score {dto.Score} for EnrollmentID {dto.EnrollmentId} on AssessmentID {assessmentId}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<AssessmentResultDetailsDto>
            {
                Success = true,
                Data = new AssessmentResultDetailsDto(result.ID, result.AssessmentID, result.EnrollmentID, result.Score)
            };
        }

        public async Task<ServiceResult<List<AssessmentResultDetailsDto>>> GetForAssessmentAsync(
            int assessmentId,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var sectionId = await AccessGuard.GetAssessmentSectionIdAsync(_db, assessmentId, cancellationToken);
            if (sectionId is null)
            {
                return Fail<List<AssessmentResultDetailsDto>>(ErrorType.NotFound, "Assessment not found.");
            }

            var authorized = await AuthorizeSectionAsync(caller, sectionId.Value, cancellationToken);
            if (!authorized)
            {
                return Fail<List<AssessmentResultDetailsDto>>(
                    ErrorType.Forbidden,
                    "You are not assigned to the section this assessment belongs to.");
            }

            var dtos = await _db.AssessmentResults
                .AsNoTracking()
                .Where(r => r.AssessmentID == assessmentId)
                .Select(r => new AssessmentResultDetailsDto(r.ID, r.AssessmentID, r.EnrollmentID, r.Score))
                .ToListAsync(cancellationToken);

            return new ServiceResult<List<AssessmentResultDetailsDto>>
            {
                Success = true,
                Data = dtos
            };
        }

        /// <summary>Admins may grade anywhere; everyone else must staff the section.</summary>
        private Task<bool> AuthorizeSectionAsync(
            CallerContext caller,
            int sectionId,
            CancellationToken cancellationToken)
            => caller.IsAdmin
                ? Task.FromResult(true)
                : AccessGuard.IsSectionStaffAsync(_db, caller.PersonId, sectionId, cancellationToken);

        public async Task<ServiceResult<List<AssessmentResultDetailsDto>>> GetForEnrollmentAsync(
            int enrollmentId,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var sectionId = await AccessGuard.GetEnrollmentSectionIdAsync(_db, enrollmentId, cancellationToken);
            if (sectionId is null)
            {
                return Fail<List<AssessmentResultDetailsDto>>(ErrorType.NotFound, "Enrollment not found.");
            }

            // Section staff/Admin may look up any enrollment in a section they teach; a
            // Student may only ever look up their own enrollment.
            var authorized = caller.IsAdmin
                || await AccessGuard.IsSectionStaffAsync(_db, caller.PersonId, sectionId.Value, cancellationToken)
                || await AccessGuard.OwnsEnrollmentAsync(_db, caller.PersonId, enrollmentId, cancellationToken);

            if (!authorized)
            {
                return Fail<List<AssessmentResultDetailsDto>>(
                    ErrorType.Forbidden,
                    "You are not authorized to view results for this enrollment.");
            }

            var dtos = await _db.AssessmentResults
                .AsNoTracking()
                .Where(r => r.EnrollmentID == enrollmentId)
                .Select(r => new AssessmentResultDetailsDto(r.ID, r.AssessmentID, r.EnrollmentID, r.Score))
                .ToListAsync(cancellationToken);

            return new ServiceResult<List<AssessmentResultDetailsDto>>
            {
                Success = true,
                Data = dtos
            };
        }

        private static ServiceResult<T> Fail<T>(ErrorType errorType, string? message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };
    }
}
