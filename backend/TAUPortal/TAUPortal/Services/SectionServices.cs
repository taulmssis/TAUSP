using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Section;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Tables;
using TAUPortal.Models.Enums;

namespace TAUPortal.Services
{
    public class SectionService : ISectionService
    {
        private readonly TAUPortalDbContext _context;
        public SectionService(TAUPortalDbContext context) => _context = context;

        private static SectionDto ToDto(Section s) => new(
            s.ID, 
            s.SectionCode, 
            s.CourseID, 
            s.Course.CourseName,
            s.SemesterID, 
            s.Semester.Name, 
            s.Capacity,
            s.Enrollments.Count(e => e.Status == EnrollmentStatus.Enrolled),
            s.Staff.Select(st => new SectionStaffDto(
                st.PersonID, 
                st.Person.FirstName, 
                st.Person.LastName, 
                st.Role.ToString()
            )).ToList());

        private IQueryable<Section> BaseQuery() =>
            _context.Sections
                .Include(s => s.Course)
                .Include(s => s.Semester)
                .Include(s => s.Enrollments)
                .Include(s => s.Staff).ThenInclude(st => st.Person);

        public async Task<List<SectionDto>> GetSectionsAsync()
            => await BaseQuery().Select(s => ToDto(s)).ToListAsync();

        public async Task<List<SectionDto>> GetSectionsByCourseAsync(int courseId)
            => await BaseQuery().Where(s => s.CourseID == courseId).Select(s => ToDto(s)).ToListAsync();

        public async Task<SectionDto?> GetSectionByIdAsync(int sectionId)
        {
            var section = await BaseQuery().FirstOrDefaultAsync(s => s.ID == sectionId);
            return section == null ? null : ToDto(section);
        }

        public async Task<SectionDto?> CreateSectionAsync(SectionCreateDto request)
        {
            var course = await _context.Courses.FindAsync(request.CourseID);
            var semester = await _context.Semesters.FindAsync(request.SemesterID);
            if (course == null || semester == null) return null;

            bool duplicate = await _context.Sections.AnyAsync(s =>
                s.CourseID == request.CourseID &&
                s.SemesterID == request.SemesterID &&
                s.SectionCode == request.SectionCode);
            if (duplicate)
                throw new InvalidOperationException("This section code already exists for this course and semester.");

            if (!request.Staff.Any(s => s.Role == nameof(SectionRole.Instructor)))
                throw new InvalidOperationException("A section must have at least one Instructor.");

            foreach (var s in request.Staff)
            {
                if (!Enum.TryParse<SectionRole>(s.Role, out _))
                    throw new InvalidOperationException($"Invalid role: {s.Role}");
            }

            var personIds = request.Staff.Select(s => s.PersonID).ToList();
            var existingPeople = await _context.People
                .Where(p => personIds.Contains(p.ID))
                .Select(p => p.ID)
                .ToListAsync();

            var missing = personIds.Except(existingPeople).ToList();
            if (missing.Count > 0)
                throw new InvalidOperationException($"Person(s) not found: {string.Join(", ", missing)}");

            var section = new Section
            {
                SectionCode = request.SectionCode,
                CourseID = request.CourseID,
                SemesterID = request.SemesterID,
                Capacity = request.Capacity,
                Staff = request.Staff.Select(s => new SectionStaff
                {
                    PersonID = s.PersonID,
                    Role = Enum.Parse<SectionRole>(s.Role)
                }).ToList()
            };

            _context.Sections.Add(section);
            await _context.SaveChangesAsync();

            return await GetSectionByIdAsync(section.ID);
        }

        public async Task<ServiceResult<SectionDto>> UpdateSectionAsync(int sectionId, SectionUpdateDto request)
        {
            var section = await BaseQuery().FirstOrDefaultAsync(s => s.ID == sectionId);
            if (section == null)
                return Fail("Section not found.");

            bool duplicate = await _context.Sections.AnyAsync(s =>
                s.ID != sectionId &&
                s.CourseID == section.CourseID &&
                s.SemesterID == section.SemesterID &&
                s.SectionCode == request.SectionCode);
            if (duplicate)
                return Fail("This section code already exists for this course and semester.");

            section.SectionCode = request.SectionCode;
            section.Capacity = request.Capacity;

            await _context.SaveChangesAsync();

            return new ServiceResult<SectionDto> { Success = true, Data = ToDto(section) };
        }

        public async Task<ServiceResult<SectionDto>> AddStaffAsync(int sectionId, SectionAddStaffDto request)
        {
            var section = await BaseQuery().FirstOrDefaultAsync(s => s.ID == sectionId);
            if (section == null)
                return Fail("Section not found.");

            var person = await _context.People.FindAsync(request.PersonID);
            if (person == null)
                return Fail("Person not found.");

            bool alreadyAssigned = section.Staff.Any(s => s.PersonID == request.PersonID);
            if (alreadyAssigned)
                return Fail("This person is already assigned to this section.");

            if (!Enum.TryParse<SectionRole>(request.Role, out var role))
                return Fail("Invalid role.");

            _context.SectionStaff.Add(new SectionStaff
            {
                SectionID = sectionId,
                PersonID = request.PersonID,
                Role = role
            });

            await _context.SaveChangesAsync();

            var updated = await BaseQuery().FirstAsync(s => s.ID == sectionId);
            return new ServiceResult<SectionDto> { Success = true, Data = ToDto(updated) };
        }

        public async Task<ServiceResult<SectionDto>> RemoveStaffAsync(int sectionId, int personId)
        {
            var section = await BaseQuery().FirstOrDefaultAsync(s => s.ID == sectionId);
            if (section == null)
                return Fail("Section not found.");

            var staffEntry = section.Staff.FirstOrDefault(s => s.PersonID == personId);
            if (staffEntry == null)
                return Fail("This person is not assigned to this section.");

            bool isOnlyInstructor = staffEntry.Role == SectionRole.Instructor &&
                section.Staff.Count(s => s.Role == SectionRole.Instructor) == 1;
            if (isOnlyInstructor)
                return Fail("Cannot remove the only instructor from a section.");

            _context.SectionStaff.Remove(staffEntry);
            await _context.SaveChangesAsync();

            var updated = await BaseQuery().FirstAsync(s => s.ID == sectionId);
            return new ServiceResult<SectionDto> { Success = true, Data = ToDto(updated) };
        }

        public async Task<ServiceResult<SectionDto>> DeleteSectionAsync(int sectionId)
        {
            var section = await BaseQuery().FirstOrDefaultAsync(s => s.ID == sectionId);
            if (section == null)
                return Fail("Section not found.");

            var dto = ToDto(section);
            _context.Sections.Remove(section);
            await _context.SaveChangesAsync();

            return new ServiceResult<SectionDto> { Success = true, Data = dto };
        }

        private static ServiceResult<SectionDto> Fail(string message)
            => new() { Success = false, ErrorMessage = message };
    }
}