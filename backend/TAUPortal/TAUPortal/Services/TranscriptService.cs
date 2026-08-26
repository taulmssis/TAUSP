using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Transcript;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class TranscriptService : ITranscriptService
    {
        private readonly TAUPortalDbContext _context;

        public TranscriptService(TAUPortalDbContext context)
        {
            _context = context;
        }

        public async Task<ServiceResult<TranscriptDto>> GetTranscriptAsync(
            int studentId,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var studentExists = await _context.Students.AnyAsync(s => s.ID == studentId, cancellationToken);
            if (!studentExists)
            {
                return Fail<TranscriptDto>(ErrorType.NotFound, "Student not found.");
            }

            var authorized = caller.IsAdmin ||
                await AccessGuard.IsSelfAsync(_context, caller.PersonId, studentId, cancellationToken) ||
                await AccessGuard.TeachesStudentAsync(_context, caller.PersonId, studentId, cancellationToken);

            if (!authorized)
            {
                return Fail<TranscriptDto>(ErrorType.Forbidden, "You do not have access to this student's transcript.");
            }

            var (semesters, cumulativeGpa) = await ComputeAndPersistAsync(studentId, cancellationToken);

            return new ServiceResult<TranscriptDto>
            {
                Success = true,
                Data = new TranscriptDto(studentId, cumulativeGpa, semesters)
            };
        }

        public async Task RecomputeGpaAsync(int studentId, CancellationToken cancellationToken = default)
        {
            await ComputeAndPersistAsync(studentId, cancellationToken);
        }

        private async Task<(List<TranscriptSemesterDto> Semesters, decimal? CumulativeGpa)> ComputeAndPersistAsync(
            int studentId,
            CancellationToken cancellationToken)
        {
            var student = await _context.Students
                .Include(s => s.Department)
                .FirstOrDefaultAsync(s => s.ID == studentId, cancellationToken);

            if (student is null)
            {
                return (new List<TranscriptSemesterDto>(), null);
            }

            var completedEnrollments = await _context.Enrollments
                .Where(e => e.StudentID == studentId && e.Status == EnrollmentStatus.Complete)
                .Include(e => e.Section).ThenInclude(s => s.Course)
                .Include(e => e.Section).ThenInclude(s => s.Semester)
                .Include(e => e.SectionGrade)
                .ToListAsync(cancellationToken);

            // A retaken course only counts once toward GPA - the most recent attempt
            // supersedes earlier ones, matching how retakes are meant to work.
            var countedEnrollments = completedEnrollments
                .Where(e => e.SectionGrade is not null)
                .GroupBy(e => e.Section.CourseID)
                .Select(g => g.OrderByDescending(e => e.AttemptNo).First())
                .ToList();

            var semesterGroups = countedEnrollments
                .GroupBy(e => e.Section.Semester)
                .OrderBy(g => g.Key.StartDate)
                .ToList();

            var semesterDtos = new List<TranscriptSemesterDto>();
            var allCourseGrades = new List<CourseGrade>();

            var existingRecords = await _context.GPARecords
                .Where(r => r.StudentID == studentId)
                .ToListAsync(cancellationToken);

            foreach (var semesterGroup in semesterGroups)
            {
                var semester = semesterGroup.Key;
                var courseDtos = new List<TranscriptCourseDto>();
                var semesterCourseGrades = new List<CourseGrade>();

                foreach (var enrollment in semesterGroup)
                {
                    var letterGrade = enrollment.SectionGrade!.LetterGrade;
                    decimal gradePoint;

                    try
                    {
                        gradePoint = GradeConverter.ConvertToGPA(student.Department.GradeSystem, letterGrade);
                    }
                    catch (ArgumentException)
                    {
                        // A letter grade that doesn't map to this department's grade system
                        // (bad/legacy data) is still shown on the transcript, it just isn't
                        // counted toward GPA rather than failing the whole request.
                        continue;
                    }

                    var course = enrollment.Section.Course;
                    var courseGrade = new CourseGrade(gradePoint, course.TAUCredits);

                    courseDtos.Add(new TranscriptCourseDto(
                        course.CourseCode,
                        course.CourseName,
                        course.TAUCredits,
                        course.ECTSCredits,
                        letterGrade,
                        gradePoint));

                    semesterCourseGrades.Add(courseGrade);
                    allCourseGrades.Add(courseGrade);
                }

                var semesterGpa = semesterCourseGrades.Count > 0
                    ? GpaCalculator.CalculateGpa(semesterCourseGrades)
                    : 0m;

                semesterDtos.Add(new TranscriptSemesterDto(semester.ID, semester.Name, semesterGpa, courseDtos));

                var record = existingRecords.FirstOrDefault(r => r.SemesterID == semester.ID);
                if (record is null)
                {
                    _context.GPARecords.Add(new GPARecord
                    {
                        StudentID = studentId,
                        SemesterID = semester.ID,
                        SemesterGPA = semesterGpa
                    });
                }
                else
                {
                    record.SemesterGPA = semesterGpa;
                }
            }

            decimal? cumulativeGpa = allCourseGrades.Count > 0
                ? GpaCalculator.CalculateGpa(allCourseGrades)
                : null;

            student.CurrentCGPA = cumulativeGpa;

            await _context.SaveChangesAsync(cancellationToken);

            return (semesterDtos, cumulativeGpa);
        }

        private static ServiceResult<T> Fail<T>(ErrorType errorType, string message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };
    }
}
