using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Assignment;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class AssessmentService : IAssessmentService
    {
        private readonly TAUPortalDbContext _context;
        private readonly IAuditLogService _auditLogService;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public AssessmentService(
            TAUPortalDbContext context,
            IAuditLogService auditLogService,
            IHttpContextAccessor httpContextAccessor)
        {
            _context = context;
            _auditLogService = auditLogService;
            _httpContextAccessor = httpContextAccessor;
        }

        private static AssessmentDetailsDto ToDto(Assessment a) => new(
            a.ID, a.SectionID, a.Title, a.Weight, a.Type, a.ScheduledStart, a.ScheduledEnd);

        public async Task<List<AssessmentDetailsDto>> GetAssessmentsAsync(CancellationToken cancellationToken = default)
        {
            return await _context.Assessments
                .Select(a => new AssessmentDetailsDto(
                    a.ID, a.SectionID, a.Title, a.Weight, a.Type, a.ScheduledStart, a.ScheduledEnd))
                .ToListAsync(cancellationToken);
        }

        public async Task<ServiceResult<AssessmentDetailsDto>> GetAssessmentDetailsAsync(
            int assessmentId,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var assessment = await _context.Assessments.FirstOrDefaultAsync(a => a.ID == assessmentId, cancellationToken);
            if (assessment == null)
                return Fail(ErrorType.NotFound, "Assessment not found.");

            var authorized = caller.IsAdmin ||
                await AccessGuard.IsSectionStaffAsync(_context, caller.PersonId, assessment.SectionID, cancellationToken);

            if (!authorized)
                return Fail(ErrorType.Forbidden, "You are not assigned to the section this assessment belongs to.");

            return new ServiceResult<AssessmentDetailsDto> { Success = true, Data = ToDto(assessment) };
        }

        public async Task<ServiceResult<List<AssessmentDetailsDto>>> GetAssessmentsBySectionIdAsync(int sectionId, CallerContext caller, CancellationToken cancellationToken = default)
        {
            // Staff/admin can see any section; a student can only see the section they're enrolled in.
            var authorized = caller.IsAdmin ||
                await AccessGuard.IsSectionStaffAsync(_context, caller.PersonId, sectionId, cancellationToken) ||
                await AccessGuard.IsEnrolledInSectionAsync(_context, caller.PersonId, sectionId, cancellationToken);

            if (!authorized)
            {
                return new ServiceResult<List<AssessmentDetailsDto>>
                {
                    Success = false,
                    ErrorType = ErrorType.Forbidden,
                    ErrorMessage = "You do not have access to this section's assessments."
                };
            }

            var assessments = await _context.Assessments
                .Where(a => a.SectionID == sectionId)
                .Select(a => new AssessmentDetailsDto(
                    a.ID, a.SectionID, a.Title, a.Weight, a.Type, a.ScheduledStart, a.ScheduledEnd))
                .ToListAsync(cancellationToken);

            return new ServiceResult<List<AssessmentDetailsDto>> { Success = true, Data = assessments };
        }

        public async Task<ServiceResult<AssessmentDetailsDto>> CreateAssessmentAsync(
            AssessmentCreateDto request,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var section = await _context.Sections.FirstOrDefaultAsync(s => s.ID == request.SectionId, cancellationToken);
            if (section == null)
                return Fail(ErrorType.NotFound, "Section not found.");

            var authorized = caller.IsAdmin ||
                await AccessGuard.IsSectionStaffAsync(_context, caller.PersonId, request.SectionId, cancellationToken);

            if (!authorized)
                return Fail(ErrorType.Forbidden, "You are not assigned to this section.");

            // A section's assessment weights represent shares of one whole grade, so the
            // running total must never exceed 1.0. It is allowed to sit below 1.0 while a
            // semester is still being set up; only overshoot is rejected here.
            var existingWeight = await _context.Assessments
                .Where(a => a.SectionID == request.SectionId)
                .SumAsync(a => a.Weight, cancellationToken);

            if (existingWeight + request.Weight > 1.0m)
                return Fail(
                    ErrorType.Validation,
                    $"Total assessment weight for this section would become {existingWeight + request.Weight:0.##}, which exceeds 1.0. Remaining available weight is {1.0m - existingWeight:0.##}.");

            var assessment = new Assessment
            {
                SectionID = request.SectionId,
                Type = request.Type,
                Title = request.Title,
                Weight = request.Weight,
                // Npgsql refuses to write a DateTime with Kind=Unspecified into a
                // "timestamp with time zone" column (throws ArgumentException, which
                // surfaced here as a misleading "data conflict"). A client that omits
                // the UTC offset/'Z' suffix gets Kind=Unspecified from JSON deserialization,
                // so treat that as UTC rather than rejecting it.
                ScheduledStart = EnsureUtc(request.ScheduledStart),
                ScheduledEnd = EnsureUtc(request.ScheduledEnd)
            };

            _context.Assessments.Add(assessment);

            // No uniqueness rule is pre-checked above, so this is purely a safety net:
            // any constraint violation the DB itself enforces surfaces as a Conflict
            // instead of an unhandled exception.
            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Could not create assessment due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.AssessmentCreated,
                _httpContextAccessor.GetUserId(),
                $"Created AssessmentID {assessment.ID} ({assessment.Title}) for SectionID {assessment.SectionID}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<AssessmentDetailsDto> { Success = true, Data = ToDto(assessment) };
        }

        public async Task<ServiceResult<AssessmentDetailsDto>> UpdateAssessmentAsync(
            int assessmentId,
            AssessmentUpdateDto request,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var assessment = await _context.Assessments.FirstOrDefaultAsync(a => a.ID == assessmentId, cancellationToken);
            if (assessment == null)
                return Fail(ErrorType.NotFound, "Assessment not found.");

            var authorized = caller.IsAdmin ||
                await AccessGuard.IsSectionStaffAsync(_context, caller.PersonId, assessment.SectionID, cancellationToken);

            if (!authorized)
                return Fail(ErrorType.Forbidden, "You are not assigned to the section this assessment belongs to.");

            if (request.Title != null)
                assessment.Title = request.Title;

            if (request.Weight.HasValue)
            {
                var otherWeight = await _context.Assessments
                    .Where(a => a.SectionID == assessment.SectionID && a.ID != assessmentId)
                    .SumAsync(a => a.Weight, cancellationToken);

                if (otherWeight + request.Weight.Value > 1.0m)
                    return Fail(
                        ErrorType.Validation,
                        $"Total assessment weight for this section would become {otherWeight + request.Weight.Value:0.##}, which exceeds 1.0. Remaining available weight is {1.0m - otherWeight:0.##}.");

                assessment.Weight = request.Weight.Value;
            }

            if (request.Type.HasValue)
                assessment.Type = request.Type.Value;

            if (request.ScheduledStart.HasValue)
                assessment.ScheduledStart = EnsureUtc(request.ScheduledStart.Value);

            if (request.ScheduledEnd.HasValue)
                assessment.ScheduledEnd = EnsureUtc(request.ScheduledEnd.Value);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return Fail(ErrorType.Conflict, "This assessment was modified by someone else. Please reload and try again.");
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Could not update assessment due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.AssessmentUpdated,
                _httpContextAccessor.GetUserId(),
                $"Updated AssessmentID {assessment.ID}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<AssessmentDetailsDto> { Success = true, Data = ToDto(assessment) };
        }

        public async Task<ServiceResult<AssessmentDetailsDto>> DeleteAssessmentAsync(
            int assessmentId,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var assessment = await _context.Assessments.FirstOrDefaultAsync(a => a.ID == assessmentId, cancellationToken);
            if (assessment == null)
                return Fail(ErrorType.NotFound, "Assessment not found.");

            var authorized = caller.IsAdmin ||
                await AccessGuard.IsSectionStaffAsync(_context, caller.PersonId, assessment.SectionID, cancellationToken);

            if (!authorized)
                return Fail(ErrorType.Forbidden, "You are not assigned to the section this assessment belongs to.");

            var dto = ToDto(assessment);
            _context.Assessments.Remove(assessment);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Cannot delete this assessment because related records still reference it.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.AssessmentDeleted,
                _httpContextAccessor.GetUserId(),
                $"Deleted AssessmentID {assessmentId} ({dto.Title}).",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<AssessmentDetailsDto> { Success = true, Data = dto };
        }

        private static ServiceResult<AssessmentDetailsDto> Fail(ErrorType errorType, string message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };

        private static DateTime EnsureUtc(DateTime value) =>
            value.Kind == DateTimeKind.Utc ? value : DateTime.SpecifyKind(value, DateTimeKind.Utc);
    }
}
