using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Semester;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class SemesterService : ISemesterService
    {
        private readonly TAUPortalDbContext _context;
        private readonly IAuditLogService _auditLogService;
        private readonly IHttpContextAccessor _httpContextAccessor;
        // NEW: runs the start-of-Fall-semester promotion rules the moment a
        // Fall semester becomes active - see MaybePromoteForFallActivationAsync.
        private readonly IStudentPromotionService _studentPromotionService;

        public SemesterService(
            TAUPortalDbContext context,
            IAuditLogService auditLogService,
            IHttpContextAccessor httpContextAccessor,
            IStudentPromotionService studentPromotionService)
        {
            _context = context;
            _auditLogService = auditLogService;
            _httpContextAccessor = httpContextAccessor;
            _studentPromotionService = studentPromotionService;
        }

        private static SemesterDto ToDto(Semester s) =>
            new(s.ID, s.Name, s.StartDate, s.EndDate, s.IsActive);

        public async Task<List<SemesterDto>> GetSemestersAsync(CancellationToken cancellationToken = default)
            => await _context.Semesters.Select(s => ToDto(s)).ToListAsync(cancellationToken);

        public async Task<ServiceResult<SemesterDto>> GetSemesterByIdAsync(int semesterId, CancellationToken cancellationToken = default)
        {
            var semester = await _context.Semesters.FirstOrDefaultAsync(s => s.ID == semesterId, cancellationToken);
            if (semester == null)
                return Fail(ErrorType.NotFound, "Semester not found.");

            return new ServiceResult<SemesterDto> { Success = true, Data = ToDto(semester) };
        }

        public async Task<ServiceResult<SemesterDto>> CreateSemesterAsync(SemesterCreateDto request, CancellationToken cancellationToken = default)
        {
            bool duplicateName = await _context.Semesters.AnyAsync(s => s.Name == request.Name, cancellationToken);
            if (duplicateName)
                return Fail(ErrorType.Conflict, "A semester with this name already exists.");

            if (request.IsActive)
            {
                var currentlyActive = await _context.Semesters.FirstOrDefaultAsync(s => s.IsActive, cancellationToken);
                if (currentlyActive != null)
                {
                    currentlyActive.IsActive = false;
                }
            }

            var semester = new Semester
            {
                Name = request.Name,
                StartDate = request.StartDate,
                EndDate = request.EndDate,
                IsActive = request.IsActive
            };

            _context.Semesters.Add(semester);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Could not create semester due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.SemesterCreated,
                _httpContextAccessor.GetUserId(),
                $"Created SemesterID {semester.ID} ({semester.Name}).",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            // A brand-new semester created already-active and named "Fall ..."
            // counts as that Fall semester starting - run promotion the same as
            // activating an existing one.
            if (semester.IsActive)
            {
                await MaybePromoteForFallActivationAsync(semester, cancellationToken);
            }

            return new ServiceResult<SemesterDto> { Success = true, Data = ToDto(semester) };
        }

        public async Task<ServiceResult<SemesterDto>> UpdateSemesterAsync(int semesterId, SemesterUpdateDto request, CancellationToken cancellationToken = default)
        {
            var semester = await _context.Semesters.FirstOrDefaultAsync(s => s.ID == semesterId, cancellationToken);
            if (semester == null)
                return Fail(ErrorType.NotFound, "Semester not found.");

            bool duplicateName = await _context.Semesters.AnyAsync(s => s.ID != semesterId && s.Name == request.Name, cancellationToken);
            if (duplicateName)
                return Fail(ErrorType.Conflict, "A semester with this name already exists.");

            // Captured before IsActive is overwritten below - this is the
            // "rising edge" (was inactive, is becoming active) that both
            // deactivates the previously-active semester and, further down,
            // decides whether to run Fall promotion.
            bool isActivating = request.IsActive && !semester.IsActive;

            if (isActivating)
            {
                var currentlyActive = await _context.Semesters
                    .FirstOrDefaultAsync(s => s.IsActive && s.ID != semesterId, cancellationToken);
                if (currentlyActive != null)
                {
                    currentlyActive.IsActive = false;
                }
            }

            semester.Name = request.Name;
            semester.StartDate = request.StartDate;
            semester.EndDate = request.EndDate;
            semester.IsActive = request.IsActive;

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return Fail(ErrorType.Conflict, "This semester was modified by someone else. Please reload and try again.");
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Could not update semester due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.SemesterUpdated,
                _httpContextAccessor.GetUserId(),
                $"Updated SemesterID {semester.ID}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            if (isActivating)
            {
                await MaybePromoteForFallActivationAsync(semester, cancellationToken);
            }

            return new ServiceResult<SemesterDto> { Success = true, Data = ToDto(semester) };
        }

        public async Task<ServiceResult<SemesterDto>> DeleteSemesterAsync(int semesterId, CancellationToken cancellationToken = default)
        {
            var semester = await _context.Semesters.FirstOrDefaultAsync(s => s.ID == semesterId, cancellationToken);
            if (semester == null)
                return Fail(ErrorType.NotFound, "Semester not found.");

            var dto = ToDto(semester);
            _context.Semesters.Remove(semester);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Cannot delete this semester because related records still reference it.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.SemesterDeleted,
                _httpContextAccessor.GetUserId(),
                $"Deleted SemesterID {semesterId} ({dto.Name}).",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<SemesterDto> { Success = true, Data = dto };
        }

        // NEW: TAUSP's academic year runs on Fall-semester boundaries - the
        // moment a semester whose Name contains "Fall" becomes the active one,
        // every non-graduated student is promoted a year (held back instead if
        // their last two consecutive semester GPAs were both below 1.8; marked
        // graduated instead of promoted past year 4). See
        // StudentPromotionService for the actual rule.
        //
        // Detecting "Fall" from the semester's free-text Name is a pragmatic
        // choice matching how Semester is already modeled here (just
        // Name/StartDate/EndDate/IsActive, no Season/Term enum) - it relies on
        // whoever creates semesters naming Fall ones consistently (e.g.
        // "Fall 2026"). If that's not reliable enough in practice, the fix is
        // to add a proper Season field to Semester and switch this check to
        // read that instead - ask and I'll do that version.
        private async Task MaybePromoteForFallActivationAsync(Semester semester, CancellationToken cancellationToken)
        {
            if (!semester.Name.Contains("Fall", StringComparison.OrdinalIgnoreCase))
                return;

            var summary = await _studentPromotionService.PromoteStudentsAsync(cancellationToken);

            await _auditLogService.LogAsync(
                AuditEventType.StudentsPromotedForSemester,
                _httpContextAccessor.GetUserId(),
                $"Fall semester '{semester.Name}' (ID {semester.ID}) activated - " +
                $"{summary.Promoted} promoted, {summary.HeldBack} held back (low CGPA), " +
                $"{summary.Graduated} graduated, of {summary.TotalConsidered} non-graduated students considered.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);
        }

        private static ServiceResult<SemesterDto> Fail(ErrorType errorType, string message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };
    }
}