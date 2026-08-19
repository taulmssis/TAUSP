using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Semester;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class SemesterService : ISemesterService
    {
        private readonly TAUPortalDbContext _context;
        public SemesterService(TAUPortalDbContext context) => _context = context;

        private static SemesterDto ToDto(Semester s) =>
            new(s.ID, s.Name, s.StartDate, s.EndDate, s.IsActive);

        public async Task<List<SemesterDto>> GetSemestersAsync()
            => await _context.Semesters.Select(s => ToDto(s)).ToListAsync();

        public async Task<SemesterDto?> GetSemesterByIdAsync(int semesterId)
        {
            var semester = await _context.Semesters.FirstOrDefaultAsync(s => s.ID == semesterId);
            return semester == null ? null : ToDto(semester);
        }

        public async Task<SemesterDto> CreateSemesterAsync(SemesterCreateDto request)
        {
            bool duplicateName = await _context.Semesters.AnyAsync(s => s.Name == request.Name);
            if (duplicateName)
                throw new InvalidOperationException("A semester with this name already exists.");

            if (request.IsActive)
            {
                var currentlyActive = await _context.Semesters.FirstOrDefaultAsync(s => s.IsActive);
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
            await _context.SaveChangesAsync();

            return ToDto(semester);
        }

        public async Task<ServiceResult<SemesterDto>> UpdateSemesterAsync(int semesterId, SemesterUpdateDto request)
        {
            var semester = await _context.Semesters.FirstOrDefaultAsync(s => s.ID == semesterId);
            if (semester == null)
                return new ServiceResult<SemesterDto> { Success = false, ErrorMessage = "Semester not found." };

            bool duplicateName = await _context.Semesters.AnyAsync(s => s.ID != semesterId && s.Name == request.Name);
            if (duplicateName)
                return new ServiceResult<SemesterDto> { Success = false, ErrorMessage = "A semester with this name already exists." };

            if (request.IsActive && !semester.IsActive)
            {
                var currentlyActive = await _context.Semesters
                    .FirstOrDefaultAsync(s => s.IsActive && s.ID != semesterId);
                if (currentlyActive != null)
                {
                    currentlyActive.IsActive = false;
                }
            }

            semester.Name = request.Name;
            semester.StartDate = request.StartDate;
            semester.EndDate = request.EndDate;
            semester.IsActive = request.IsActive;

            await _context.SaveChangesAsync();

            return new ServiceResult<SemesterDto> { Success = true, Data = ToDto(semester) };
        }

        public async Task<ServiceResult<SemesterDto>> DeleteSemesterAsync(int semesterId)
        {
            var semester = await _context.Semesters.FirstOrDefaultAsync(s => s.ID == semesterId);
            if (semester == null)
                return new ServiceResult<SemesterDto> { Success = false, ErrorMessage = "Semester not found." };

            var dto = ToDto(semester);
            _context.Semesters.Remove(semester);
            await _context.SaveChangesAsync();

            return new ServiceResult<SemesterDto> { Success = true, Data = dto };
        }
    }
}