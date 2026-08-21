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
        public SemesterService(TAUPortalDbContext context) => _context = context;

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

            // The duplicate-name check above isn't atomic with this insert, so a race
            // can still hit the unique index; report it as Conflict instead of crashing.
            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Could not create semester due to a data conflict.");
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

            // Same TOCTOU gap as CreateSemesterAsync: the duplicate-name check can be
            // stale by save time, so let the unique index have the final say and surface
            // that as a Conflict rather than an unhandled exception.
            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Could not update semester due to a data conflict.");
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

            // Section references Semester with a Restrict delete behavior on purpose, so
            // deleting a semester that still has sections throws here instead of silently
            // cascading away academic history.
            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Cannot delete this semester because related records still reference it.");
            }

            return new ServiceResult<SemesterDto> { Success = true, Data = dto };
        }

        private static ServiceResult<SemesterDto> Fail(ErrorType errorType, string message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };
    }
}
