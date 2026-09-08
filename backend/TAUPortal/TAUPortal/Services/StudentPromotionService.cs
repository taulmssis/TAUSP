using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Student;
using TAUPortal.Interfaces;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class StudentPromotionService : IStudentPromotionService
    {
        private const decimal HoldBackGpaThreshold = 1.8m;

        private readonly TAUPortalDbContext _context;

        public StudentPromotionService(TAUPortalDbContext context)
        {
            _context = context;
        }

        public async Task<StudentPromotionSummaryDto> PromoteStudentsAsync(
            CancellationToken cancellationToken = default)
        {
            var students = await _context.Students
                .Where(s => !s.IsGraduated)
                .ToListAsync(cancellationToken);

            var gpaHistory = await _context.GPARecords
                .Include(r => r.Semester)
                .OrderByDescending(r => r.Semester.StartDate)
                .ToListAsync(cancellationToken);

            var historyByStudent = gpaHistory
                .GroupBy(r => r.StudentID)
                .ToDictionary(g => g.Key, g => g.ToList());

            int promoted = 0;
            int heldBack = 0;
            int graduated = 0;

            foreach (var student in students)
            {
                var history = historyByStudent.TryGetValue(student.ID, out var records)
                    ? records
                    : new List<GPARecord>();

                bool heldBackByGpa = history.Count >= 2 &&
                    history[0].SemesterGPA < HoldBackGpaThreshold &&
                    history[1].SemesterGPA < HoldBackGpaThreshold;

                if (heldBackByGpa)
                {
                    heldBack++;
                    continue;
                }

                if (student.YearOfStudy >= 4)
                {
                    student.IsGraduated = true;
                    graduated++;
                }
                else
                {
                    student.YearOfStudy += 1;
                    promoted++;
                }
            }

            if (promoted > 0 || graduated > 0)
            {
                await _context.SaveChangesAsync(cancellationToken);
            }

            return new StudentPromotionSummaryDto(students.Count, promoted, heldBack, graduated);
        }
    }
}