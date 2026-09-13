using Microsoft.EntityFrameworkCore;
using System.Linq;
using TAUPortal.Data;
using TAUPortal.Dtos.Grading;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class GradingService : IGradingService
    {
        private readonly TAUPortalDbContext _db;
        private readonly IAuditLogService _auditLogService;
        private readonly IHttpContextAccessor _httpContextAccessor;
        private readonly ITranscriptService _transcriptService;

        public GradingService(
            TAUPortalDbContext db,
            IAuditLogService auditLogService,
            IHttpContextAccessor httpContextAccessor,
            ITranscriptService transcriptService)
        {
            _db = db;
            _auditLogService = auditLogService;
            _httpContextAccessor = httpContextAccessor;
            _transcriptService = transcriptService;
        }

        public async Task<ServiceResult<FinalGradeReferenceDto>> GetFinalReferenceAsync(
            int enrollmentId,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var enrollment = await _db.Enrollments
                .Include(e => e.Section)
                    .ThenInclude(s => s.Assessments)
                .FirstOrDefaultAsync(e => e.ID == enrollmentId, cancellationToken);

            if (enrollment is null)
            {
                return Fail<FinalGradeReferenceDto>(ErrorType.NotFound, "Enrollment not found.");
            }

            // The role attribute on the controller only proves the caller is teaching staff
            // somewhere; this proves they teach *this* enrollment's section.
            var authorized = await AuthorizeSectionAsync(caller, enrollment.SectionID, cancellationToken);
            if (!authorized)
            {
                return Fail<FinalGradeReferenceDto>(
                    ErrorType.Forbidden,
                    "You are not assigned to the section this enrollment belongs to.");
            }

            var results = await _db.AssessmentResults
                .Include(r => r.Assessment)
                .Where(r => r.EnrollmentID == enrollmentId)
                .ToListAsync(cancellationToken);

            var totalAssessments = enrollment.Section.Assessments.Count;

            if (results.Count == 0)
            {
                return new ServiceResult<FinalGradeReferenceDto>
                {
                    Success = true,
                    Data = new FinalGradeReferenceDto(enrollmentId, 0, 0, totalAssessments)
                };
            }

            decimal weightedScore;
            try
            {
                weightedScore = GradeCalculator.CalculateFinalResult(results);
            }
            catch (GradeWeightMismatchException ex)
            {
                return Fail<FinalGradeReferenceDto>(ErrorType.Validation, ex.Message);
            }

            return new ServiceResult<FinalGradeReferenceDto>
            {
                Success = true,
                Data = new FinalGradeReferenceDto(enrollmentId, weightedScore, results.Count, totalAssessments)
            };
        }

        public async Task<ServiceResult<SectionGradeDetailsDto>> SubmitLetterGradeAsync(
            int enrollmentId,
            SectionGradeUpsertDto dto,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var enrollment = await _db.Enrollments
                .Include(e => e.Section)
                    .ThenInclude(s => s.Course)
                        .ThenInclude(c => c.Department)
                .FirstOrDefaultAsync(e => e.ID == enrollmentId, cancellationToken);

            if (enrollment is null)
            {
                return Fail<SectionGradeDetailsDto>(ErrorType.NotFound, "Enrollment not found.");
            }

            var isSectionStaff = await AccessGuard.IsSectionStaffAsync(
                    _db,
                    caller.PersonId,
                    enrollment.SectionID,
                    cancellationToken);

            var isDepartmentHead = !caller.IsAdmin &&
                await AccessGuard.IsDepartmentHeadAsync(
                    _db,
                    caller.PersonId,
                    enrollment.Section.Course.DepartmentID,
                    cancellationToken);

            if (!caller.IsAdmin && !isSectionStaff && !isDepartmentHead)
            {
                return Fail<SectionGradeDetailsDto>(
                    ErrorType.Forbidden,
                    "You are not authorized to submit a final grade for this enrollment.");
            }

            if (string.IsNullOrWhiteSpace(dto.LetterGrade))
            {
                return Fail<SectionGradeDetailsDto>(ErrorType.Validation, "Letter grade is required.");
            }

            var normalizedGrade = dto.LetterGrade.Trim().ToUpperInvariant();
            var gradeSystem = enrollment.Section.Course.Department.GradeSystem;

            try
            {
                GradeConverter.ConvertToGPA(gradeSystem, normalizedGrade);
            }
            catch (ArgumentException ex)
            {
                return Fail<SectionGradeDetailsDto>(ErrorType.Validation, ex.Message);
            }

            var sectionGrade = await _db.SectionGrades
                .FirstOrDefaultAsync(g => g.EnrollmentID == enrollmentId, cancellationToken);

            var now = DateTime.UtcNow;

            // The correction clock starts only once: at the first RecordedAt value.
            // Updating a grade must never restart the clock through UpdatedAt.
            if (sectionGrade is not null && !caller.IsAdmin)
            {
                var correctionHours = isDepartmentHead ? 72 : 24;
                var correctionDeadline = sectionGrade.RecordedAt.AddHours(correctionHours);

                if (now > correctionDeadline)
                {
                    var message = isDepartmentHead
                        ? "The 3-day coordinator correction window for this final grade has closed."
                        : "The 24-hour instructor edit window for this final grade has closed. A department coordinator may still correct it within 3 days of the original submission.";

                    return Fail<SectionGradeDetailsDto>(ErrorType.Forbidden, message);
                }
            }

            var isNewGrade = sectionGrade is null;

            if (isNewGrade)
            {
                sectionGrade = new SectionGrade
                {
                    EnrollmentID = enrollmentId,
                    LetterGrade = normalizedGrade,
                    RecordedAt = now,
                    UpdatedAt = now
                };
                _db.SectionGrades.Add(sectionGrade);
            }
            else
            {
                sectionGrade!.LetterGrade = normalizedGrade;
            }

            if (enrollment.Status == EnrollmentStatus.Enrolled)
            {
                enrollment.Status = EnrollmentStatus.Complete;
            }

            await using var transaction = await _db.Database.BeginTransactionAsync(cancellationToken);

            try
            {
                await _db.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return Fail<SectionGradeDetailsDto>(
                    ErrorType.Conflict,
                    "This grade was modified by someone else. Please reload and try again.");
            }
            catch (DbUpdateException)
            {
                return Fail<SectionGradeDetailsDto>(
                    ErrorType.Conflict,
                    "Could not save this grade due to a data conflict.");
            }

            await _transcriptService.RecomputeGpaAsync(enrollment.StudentID, cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            await _auditLogService.LogAsync(
                AuditEventType.SectionGradeSubmitted,
                _httpContextAccessor.GetUserId(),
                $"{(isNewGrade ? "Submitted" : "Updated")} letter grade '{sectionGrade.LetterGrade}' for EnrollmentID {enrollmentId}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<SectionGradeDetailsDto>
            {
                Success = true,
                Data = new SectionGradeDetailsDto(
                    sectionGrade.EnrollmentID,
                    sectionGrade.LetterGrade,
                    sectionGrade.RecordedAt,
                    sectionGrade.UpdatedAt
                )
            };
        }

        public async Task<ServiceResult<SectionGradeDetailsDto>> GetSectionGradeAsync(
            int enrollmentId,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var sectionId = await AccessGuard.GetEnrollmentSectionIdAsync(_db, enrollmentId, cancellationToken);
            if (sectionId is null)
            {
                return Fail<SectionGradeDetailsDto>(ErrorType.NotFound, "Enrollment not found.");
            }

            // Unlike AuthorizeSectionAsync (used by writes), reads also allow the student who
            // owns the enrollment - they need to be able to see their own recorded grade.
            var authorized = caller.IsAdmin
                || await AccessGuard.IsSectionStaffAsync(_db, caller.PersonId, sectionId.Value, cancellationToken)
                || await AccessGuard.OwnsEnrollmentAsync(_db, caller.PersonId, enrollmentId, cancellationToken);

            if (!authorized)
            {
                return Fail<SectionGradeDetailsDto>(
                    ErrorType.Forbidden,
                    "You are not authorized to view this grade.");
            }

            var sectionGrade = await _db.SectionGrades
                .AsNoTracking()
                .FirstOrDefaultAsync(g => g.EnrollmentID == enrollmentId, cancellationToken);

            if (sectionGrade is null)
            {
                return Fail<SectionGradeDetailsDto>(
                    ErrorType.NotFound,
                    "No final grade has been recorded for this enrollment yet.");
            }

            return new ServiceResult<SectionGradeDetailsDto>
            {
                Success = true,
                Data = new SectionGradeDetailsDto(
                    sectionGrade.EnrollmentID,
                    sectionGrade.LetterGrade,
                    sectionGrade.RecordedAt,
                    sectionGrade.UpdatedAt)
            };
        }

        public async Task<ServiceResult<List<string>>> GetValidGradesForSectionAsync(
            int sectionId,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var authorized = await AuthorizeSectionAsync(caller, sectionId, cancellationToken);
            if (!authorized)
            {
                return Fail<List<string>>(
                    ErrorType.Forbidden,
                    "You are not assigned to this section.");
            }

            var gradeSystem = await _db.Sections
                .AsNoTracking()
                .Where(s => s.ID == sectionId)
                .Select(s => (GradeSystem?)s.Course.Department.GradeSystem)
                .FirstOrDefaultAsync(cancellationToken);

            if (gradeSystem is null)
            {
                return Fail<List<string>>(ErrorType.NotFound, "Section not found.");
            }

            return new ServiceResult<List<string>>
            {
                Success = true,
                Data = GradeConverter.GetValidGrades(gradeSystem.Value).ToList()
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

        private static ServiceResult<T> Fail<T>(ErrorType errorType, string? message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };

    }
}
