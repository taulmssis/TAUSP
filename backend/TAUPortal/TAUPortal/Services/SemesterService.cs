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

        public SemesterService(
            TAUPortalDbContext context,
            IAuditLogService auditLogService,
            IHttpContextAccessor httpContextAccessor)
        {
            _context = context;
            _auditLogService = auditLogService;
            _httpContextAccessor = httpContextAccessor;
        }

        private static SemesterDto ToDto(Semester s) =>
            new(s.ID, s.Name, s.StartDate, s.EndDate, s.IsActive, s.RegistrationOpenDate, s.RegistrationCloseDate);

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

            if (request.IsActive && !semester.IsActive)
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

        public async Task<ServiceResult<SemesterDto>> SetRegistrationWindowAsync(
            int semesterId,
            SemesterRegistrationWindowDto request,
            CancellationToken cancellationToken = default)
        {
            var semester = await _context.Semesters.FirstOrDefaultAsync(s => s.ID == semesterId, cancellationToken);
            if (semester == null)
                return Fail(ErrorType.NotFound, "Semester not found.");

            if (request.RegistrationOpenDate.HasValue && request.RegistrationCloseDate.HasValue &&
                request.RegistrationCloseDate.Value <= request.RegistrationOpenDate.Value)
            {
                return Fail(ErrorType.Validation, "Registration close date must be after the open date.");
            }

            semester.RegistrationOpenDate = request.RegistrationOpenDate;
            semester.RegistrationCloseDate = request.RegistrationCloseDate;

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
                return Fail(ErrorType.Conflict, "Could not update the registration window due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.SemesterRegistrationWindowUpdated,
                _httpContextAccessor.GetUserId(),
                $"Updated registration window for SemesterID {semester.ID}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<SemesterDto> { Success = true, Data = ToDto(semester) };
        }

        private static ServiceResult<SemesterDto> Fail(ErrorType errorType, string message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };
    }
}
