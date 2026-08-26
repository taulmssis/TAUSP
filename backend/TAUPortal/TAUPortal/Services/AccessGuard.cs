using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;

namespace TAUPortal.Services
{
    internal static class AccessGuard
    {
        public static Task<bool> IsSectionStaffAsync(
            TAUPortalDbContext db,
            int personId,
            int sectionId,
            CancellationToken cancellationToken = default)
            => db.SectionStaff
                .AnyAsync(ss => ss.SectionID == sectionId && ss.PersonID == personId, cancellationToken);

        public static Task<bool> OwnsEnrollmentAsync(
            TAUPortalDbContext db,
            int personId,
            int enrollmentId,
            CancellationToken cancellationToken = default)
            => db.Enrollments
                .AnyAsync(e => e.ID == enrollmentId && e.Student.PersonID == personId, cancellationToken);
        public static Task<bool> IsSelfAsync(
            TAUPortalDbContext db,
            int personId,
            int studentId,
            CancellationToken cancellationToken = default)
            => db.Students
                .AnyAsync(s => s.ID == studentId && s.PersonID == personId, cancellationToken);

        public static Task<bool> TeachesStudentAsync(
            TAUPortalDbContext db,
            int personId,
            int studentId,
            CancellationToken cancellationToken = default)
            => db.Enrollments
                .AnyAsync(e => e.StudentID == studentId &&
                               e.Section.Staff.Any(ss => ss.PersonID == personId), cancellationToken);

        public static Task<bool> IsEnrolledInSectionAsync(
            TAUPortalDbContext db,
            int personId,
            int sectionId,
            CancellationToken cancellationToken = default)
            => db.Enrollments
                .AnyAsync(e => e.SectionID == sectionId && e.Student.PersonID == personId, cancellationToken);

        public static Task<int?> GetEnrollmentSectionIdAsync(
            TAUPortalDbContext db,
            int enrollmentId,
            CancellationToken cancellationToken = default)
            => db.Enrollments
                .Where(e => e.ID == enrollmentId)
                .Select(e => (int?)e.SectionID)
                .FirstOrDefaultAsync(cancellationToken);

        public static Task<int?> GetAssessmentSectionIdAsync(
            TAUPortalDbContext db,
            int assessmentId,
            CancellationToken cancellationToken = default)
            => db.Assessments
                .Where(a => a.ID == assessmentId)
                .Select(a => (int?)a.SectionID)
                .FirstOrDefaultAsync(cancellationToken);

        public static Task<int?> GetAssignmentSectionIdAsync(
            TAUPortalDbContext db,
            int assignmentId,
            CancellationToken cancellationToken = default)
            => db.Assignments
                .Where(a => a.ID == assignmentId)
                .Select(a => (int?)a.Assessment.SectionID)
                .FirstOrDefaultAsync(cancellationToken);

        public static Task<bool> IsDepartmentHeadAsync(
            TAUPortalDbContext db,
            int personId,
            int departmentId,
            CancellationToken cancellationToken = default)
            => db.Departments
                .AnyAsync(d => d.ID == departmentId &&
                               d.DepartmentHead != null &&
                               d.DepartmentHead.PersonID == personId, cancellationToken);
    }
}
