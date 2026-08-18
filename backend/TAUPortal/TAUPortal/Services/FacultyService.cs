using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Faculty;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class FacultyService : IFacultyService
    {
        private readonly TAUPortalDbContext _context;

        public FacultyService(TAUPortalDbContext context)
        {
            _context = context;
        }

        public async Task<List<FacultyDetailsDto>> GetFacultiesAsync()
        {
            return await _context.Faculties
                .Select(f => new FacultyDetailsDto(
                    f.ID,
                    f.Name
                ))
                .ToListAsync();
        }

        public async Task<FacultyDetailsDto?> GetFacultyByIdAsync(int facultyId)
        {
            return await _context.Faculties
                .Where(f => f.ID == facultyId)
                .Select(f => new FacultyDetailsDto(
                    f.ID,
                    f.Name
                ))
                .FirstOrDefaultAsync();
        }

        public async Task<FacultyDetailsDto?> CreateFacultyAsync(
            FacultyCreateDto request)
        {
            var faculty = new Faculty
            {
                Name = request.Name
            };

            _context.Faculties.Add(faculty);
            await _context.SaveChangesAsync();

            return new FacultyDetailsDto(
                faculty.ID,
                faculty.Name
            );
        }

        public async Task<FacultyDetailsDto?> UpdateFacultyByIdAsync(
            int facultyId,
            FacultyUpdateDto request)
        {
            var faculty = await _context.Faculties
                .FirstOrDefaultAsync(f => f.ID == facultyId);

            if (faculty == null)
                return null;

            faculty.Name = request.Name;

            await _context.SaveChangesAsync();

            return new FacultyDetailsDto(
                faculty.ID,
                faculty.Name
            );
        }

        public async Task<ServiceResult<FacultyDetailsDto>> DeleteFacultyAsync(
            int facultyId)
        {
            var faculty = await _context.Faculties
                .FirstOrDefaultAsync(f => f.ID == facultyId);

            if (faculty == null)
            {
                return new ServiceResult<FacultyDetailsDto>
                {
                    Success = false,
                    ErrorMessage = "Faculty not found."
                };
            }

            var facultyDetails = new FacultyDetailsDto(
                faculty.ID,
                faculty.Name
            );

            _context.Faculties.Remove(faculty);
            await _context.SaveChangesAsync();

            return new ServiceResult<FacultyDetailsDto>
            {
                Success = true,
                Data = facultyDetails
            };
        }
    }
}