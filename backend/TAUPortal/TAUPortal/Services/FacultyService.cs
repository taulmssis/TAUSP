using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Faculty;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class FacultyService : IFacultyService
    {
        private readonly TAUPortalDbContext _context;
        public FacultyService(TAUPortalDbContext context) => _context = context;

        private static FacultyDetailsDto ToDto(Faculty f) => new(f.ID, f.Name);

        public async Task<List<FacultyDetailsDto>> GetFacultiesAsync(CancellationToken cancellationToken = default)
        {
            return await _context.Faculties
                .Select(f => new FacultyDetailsDto(f.ID, f.Name))
                .ToListAsync(cancellationToken);
        }

        public async Task<ServiceResult<FacultyDetailsDto>> GetFacultyByIdAsync(int facultyId, CancellationToken cancellationToken = default)
        {
            var faculty = await _context.Faculties.FirstOrDefaultAsync(f => f.ID == facultyId, cancellationToken);
            if (faculty == null)
                return Fail(ErrorType.NotFound, "Faculty not found.");

            return new ServiceResult<FacultyDetailsDto> { Success = true, Data = ToDto(faculty) };
        }

        public async Task<ServiceResult<FacultyDetailsDto>> CreateFacultyAsync(FacultyCreateDto request, CancellationToken cancellationToken = default)
        {
            var faculty = new Faculty { Name = request.Name };

            _context.Faculties.Add(faculty);

            // No uniqueness rule is pre-checked above, so this is purely a safety net:
            // any constraint violation the DB itself enforces surfaces as a Conflict
            // instead of an unhandled exception.
            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Could not create faculty due to a data conflict.");
            }

            return new ServiceResult<FacultyDetailsDto> { Success = true, Data = ToDto(faculty) };
        }

        public async Task<ServiceResult<FacultyDetailsDto>> UpdateFacultyByIdAsync(int facultyId, FacultyUpdateDto request, CancellationToken cancellationToken = default)
        {
            var faculty = await _context.Faculties.FirstOrDefaultAsync(f => f.ID == facultyId, cancellationToken);
            if (faculty == null)
                return Fail(ErrorType.NotFound, "Faculty not found.");

            faculty.Name = request.Name;

            // Same as CreateFacultyAsync: no uniqueness pre-check exists here, so this
            // only guards against constraint violations the DB itself enforces.
            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Could not update faculty due to a data conflict.");
            }

            return new ServiceResult<FacultyDetailsDto> { Success = true, Data = ToDto(faculty) };
        }

        public async Task<ServiceResult<FacultyDetailsDto>> DeleteFacultyAsync(int facultyId, CancellationToken cancellationToken = default)
        {
            var faculty = await _context.Faculties.FirstOrDefaultAsync(f => f.ID == facultyId, cancellationToken);
            if (faculty == null)
                return Fail(ErrorType.NotFound, "Faculty not found.");

            var dto = ToDto(faculty);
            _context.Faculties.Remove(faculty);

            // Department references Faculty with a Restrict delete behavior on purpose,
            // so deleting a faculty that still has departments throws here instead of
            // silently cascading away academic data.
            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Cannot delete this faculty because related records still reference it.");
            }

            return new ServiceResult<FacultyDetailsDto> { Success = true, Data = dto };
        }

        private static ServiceResult<FacultyDetailsDto> Fail(ErrorType errorType, string message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };
    }
}
