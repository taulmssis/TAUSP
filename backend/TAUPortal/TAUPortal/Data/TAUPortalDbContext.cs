using Microsoft.EntityFrameworkCore;
using System;
using System.Threading;
using System.Threading.Tasks;
using TAUPortal.Models;
using TAUPortal.Models.Common;
using TAUPortal.Models.Tables;
namespace TAUPortal.Data
{
    public class TAUPortalDbContext : DbContext
    {
        public TAUPortalDbContext(DbContextOptions<TAUPortalDbContext> options) : base(options)
        {
        }
        // Tables 
        public DbSet<Person> People { get; set; }
        public DbSet<User> Users { get; set; }
        public DbSet<Role> Roles { get; set; }
        public DbSet<Student> Students { get; set; }
        public DbSet<StudentNumberSequence> StudentNumberSequences { get; set; }
        public DbSet<Instructor> Instructors { get; set; }
        public DbSet<University> Universities { get; set; }
        public DbSet<UniversityGpaPolicy> UniversityGpaPolicies { get; set; }
        public DbSet<Department> Departments { get; set; }
        public DbSet<Faculty> Faculties { get; set; }
        public DbSet<Course> Courses { get; set; }
        public DbSet<CoursePre> CoursePrerequisites { get; set; }
        public DbSet<Semester> Semesters { get; set; }
        public DbSet<Section> Sections { get; set; }
        public DbSet<SectionStaff> SectionStaff { get; set; }
        public DbSet<SectionMeeting> SectionMeetings { get; set; }
        public DbSet<Enrollment> Enrollments { get; set; }
        public DbSet<Assessment> Assessments { get; set; }
        public DbSet<AssessmentResult> AssessmentResults { get; set; }
        public DbSet<Assignment> Assignments { get; set; }
        public DbSet<AssignmentMaterial> AssignmentMaterials { get; set; }
        public DbSet<StudentSubmission> StudentSubmissions { get; set; }
        public DbSet<SubmissionFile> SubmissionFiles { get; set; }
        public DbSet<CourseMaterial> CourseMaterials { get; set; }
        public DbSet<Announcement> Announcements { get; set; }
        public DbSet<AnnouncementRead> AnnouncementReads { get; set; }
        public DbSet<StaffAnnouncementRead> StaffAnnouncementReads { get; set; }
        public DbSet<SectionGrade> SectionGrades { get; set; }
        public DbSet<GPARecord> GPARecords { get; set; }
        public DbSet<RefreshToken> RefreshTokens { get; set; }
        public DbSet<AuditLog> AuditLogs { get; set; }

        public override int SaveChanges()
        {
            ApplyAuditInfo();
            return base.SaveChanges();
        }

        public override async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
        {
            ApplyAuditInfo();
            return await base.SaveChangesAsync(cancellationToken);
        }

        private void ApplyAuditInfo()
        {
            var now = DateTime.UtcNow;

            foreach (var entry in ChangeTracker.Entries<IAuditable>())
            {
                if (entry.State == EntityState.Added)
                    entry.Entity.CreatedAt = now;
                if (entry.State is EntityState.Added or EntityState.Modified)
                    entry.Entity.UpdatedAt = now;
            }

            foreach (var entry in ChangeTracker.Entries<IHasUpdatedAt>())
            {
                if (entry.Entity is IAuditable) continue; // already stamped above
                if (entry.State is EntityState.Added or EntityState.Modified)
                    entry.Entity.UpdatedAt = now;
            }
        }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Keys

            modelBuilder.Entity<StudentNumberSequence>()
                .HasKey(s => s.Year);

            modelBuilder.Entity<University>()
                .HasKey(u => u.ID);

            modelBuilder.Entity<UniversityGpaPolicy>()
                .HasKey(p => p.ID);

            modelBuilder.Entity<CoursePre>()
            .HasKey(cp => new
            {
                cp.CourseID,
                cp.PreCourseID
            });

            modelBuilder.Entity<GPARecord>().
                HasKey(g => new
                {
                    g.StudentID,
                    g.SemesterID
                });

            modelBuilder.Entity<Assignment>(b =>
            {
                b.HasKey(a => a.ID);
                b.Property(a => a.ID).
                ValueGeneratedNever();
            });

            // Relationships

            modelBuilder.Entity<User>()
                .HasOne(u => u.Person)
                .WithOne(p => p.User)
                .HasForeignKey<User>(u => u.PersonID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<User>()
                .HasOne(u => u.Role)
                .WithMany(r => r.Users)
                .HasForeignKey(u => u.RoleID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Student>()
                .HasOne(s => s.Person)
                .WithOne(p => p.Student)
                .HasForeignKey<Student>(s => s.PersonID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Student>()
                .HasOne(s => s.Department)
                .WithMany(d => d.Students)
                .HasForeignKey(s => s.DepartmentID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Instructor>()
                .HasOne(i => i.Person)
                .WithOne(p => p.Instructor)
                .HasForeignKey<Instructor>(i => i.PersonID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Instructor>()
                .HasOne(i => i.Department)
                .WithMany(d => d.Instructors)
                .HasForeignKey(i => i.DepartmentID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<UniversityGpaPolicy>()
                .HasOne(p => p.University)
                .WithMany(u => u.GpaPolicies)
                .HasForeignKey(p => p.UniversityID)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Department>(entity =>
            {
                entity.HasOne(d => d.University)
                .WithMany(u => u.Departments)
                .HasForeignKey(d => d.UniversityID)
                .OnDelete(DeleteBehavior.Restrict);
            });

            modelBuilder.Entity<Department>()
                .HasOne(d => d.Faculty)
                .WithMany(f => f.Departments)
                .HasForeignKey(d => d.FacultyID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Department>()
                .HasOne(d => d.DepartmentHead)
                .WithOne()
                .HasForeignKey<Department>(d => d.DepartmentHeadID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Course>()
                .HasOne(c => c.Department)
                .WithMany(d => d.Courses)
                .HasForeignKey(c => c.DepartmentID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<CoursePre>()
                .HasOne(cp => cp.Course)
                .WithMany(c => c.Prerequisites)
                .HasForeignKey(cp => cp.CourseID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<CoursePre>()
                .HasOne(cp => cp.PreCourse)
                .WithMany(c => c.RequiredFor)
                .HasForeignKey(cp => cp.PreCourseID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Section>()
                .HasOne(s => s.Semester)
                .WithMany(sem => sem.Sections)
                .HasForeignKey(s => s.SemesterID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Section>()
                .HasOne(s => s.Course)
                .WithMany(c => c.Sections)
                .HasForeignKey(s => s.CourseID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<SectionStaff>()
                .HasOne(ss => ss.Section)
                .WithMany(s => s.Staff)
                .HasForeignKey(ss => ss.SectionID)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<SectionStaff>()
                .HasOne(ss => ss.Person)
                .WithMany(p => p.SectionStaff)
                .HasForeignKey(ss => ss.PersonID)
                .OnDelete(DeleteBehavior.Restrict);
            modelBuilder.Entity<SectionMeeting>()
                .HasOne(sm => sm.Section)
                .WithMany(s => s.Meetings)
                .HasForeignKey(sm => sm.SectionID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Enrollment>()
                .HasOne(e => e.Student)
                .WithMany(s => s.Enrollments)
                .HasForeignKey(e => e.StudentID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Enrollment>()
                .HasOne(e => e.Section)
                .WithMany(s => s.Enrollments)
                .HasForeignKey(e => e.SectionID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Assessment>()
                .HasOne(a => a.Section)
                .WithMany(s => s.Assessments)
                .HasForeignKey(a => a.SectionID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<AssessmentResult>()
                .HasOne(ar => ar.Assessment)
                .WithMany(a => a.AssessmentResults)
                .HasForeignKey(ar => ar.AssessmentID)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<AssessmentResult>()
                .HasOne(ar => ar.Enrollment)
                .WithMany(e => e.AssessmentResults)
                .HasForeignKey(ar => ar.EnrollmentID)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Assignment>()
                .HasOne(a => a.Assessment)
                .WithOne(a => a.Assignment)
                .HasForeignKey<Assignment>(a => a.ID)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<AssignmentMaterial>()
                .HasOne(am => am.Assignment)
                .WithMany(a => a.Materials)
                .HasForeignKey(am => am.AssignmentID)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<StudentSubmission>()
                .HasOne(ss => ss.Assignment)
                .WithMany(a => a.Submissions)
                .HasForeignKey(ss => ss.AssignmentID)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<StudentSubmission>()
                .HasOne(ss => ss.Enrollment)
                .WithMany(e => e.Submissions)
                .HasForeignKey(ss => ss.EnrollmentID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<SubmissionFile>()
                .HasOne(sf => sf.StudentSubmission)
                .WithMany(ss => ss.SubmissionFiles)
                .HasForeignKey(sf => sf.SubmissionID)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<CourseMaterial>()
                .HasOne(cm => cm.Section)
                .WithMany(s => s.CourseMaterials)
                .HasForeignKey(cm => cm.SectionID)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Announcement>()
                .HasOne(a => a.User)
                .WithMany(u => u.Announcements)
                .HasForeignKey(a => a.UserID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Announcement>()
                .HasOne(a => a.Section)
                .WithMany(s => s.Announcements)
                .HasForeignKey(a => a.SectionID)
                .OnDelete(DeleteBehavior.SetNull);

            modelBuilder.Entity<Announcement>()
                .HasOne(a => a.Department)
                .WithMany(d => d.Announcements)
                .HasForeignKey(a => a.DepartmentID)
                .OnDelete(DeleteBehavior.SetNull);

            modelBuilder.Entity<AnnouncementRead>()
                .HasOne(r => r.Announcement)
                .WithMany()
                .HasForeignKey(r => r.AnnouncementID)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<AnnouncementRead>()
                .HasOne(r => r.Student)
                .WithMany()
                .HasForeignKey(r => r.StudentID)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<StaffAnnouncementRead>()
                .HasOne(r => r.Announcement)
                .WithMany()
                .HasForeignKey(r => r.AnnouncementID)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<StaffAnnouncementRead>()
                .HasOne(r => r.Person)
                .WithMany()
                .HasForeignKey(r => r.PersonID)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<GPARecord>()
                .HasOne(g => g.Student)
                .WithMany(s => s.GPARecords)
                .HasForeignKey(g => g.StudentID)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<GPARecord>()
                .HasOne(g => g.Semester)
                .WithMany(s => s.GPARecords)
                .HasForeignKey(g => g.SemesterID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<SectionGrade>()
                .HasOne(g => g.Enrollment)
                .WithOne(e => e.SectionGrade)
                .HasForeignKey<SectionGrade>(g => g.EnrollmentID)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<RefreshToken>()
                .HasOne(rt => rt.User)
                .WithMany()
                .HasForeignKey(rt => rt.UserID)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<RefreshToken>()
                .HasOne(rt => rt.ReplacedByToken)
                .WithMany()
                .HasForeignKey(rt => rt.ReplacedByTokenID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<RefreshToken>()
                .HasIndex(rt => rt.TokenHash)
                .IsUnique();

            modelBuilder.Entity<AuditLog>()
                .HasOne(al => al.User)
                .WithMany(u => u.AuditLogs)
                .HasForeignKey(al => al.UserID)
                .OnDelete(DeleteBehavior.SetNull);

            // Index / Length

            modelBuilder.Entity<User>()
                .HasIndex(u => u.Username)
                .IsUnique();

            modelBuilder.Entity<User>()
                .HasIndex(u => u.UniversityEmail)
                .IsUnique();

            modelBuilder.Entity<User>(b =>
            {
                b.Property(u => u.Username)
                .HasMaxLength(50)
                .IsRequired();

                b.Property(u => u.UniversityEmail)
                .HasMaxLength(100)
                .IsRequired();
            });

            modelBuilder.Entity<University>()
               .Property(u => u.Name)
               .IsRequired()
               .HasMaxLength(150);

            modelBuilder.Entity<Faculty>(b =>
            {
                b.HasIndex(f => f.Name)
                .IsUnique();

                b.Property(f => f.Name)
                .HasMaxLength(100).IsRequired();
            });

            modelBuilder.Entity<Student>()
                .Property(s => s.StudentNumber)
                .HasMaxLength(8);

            modelBuilder.Entity<Student>()
                .HasIndex(s => s.StudentNumber)
                .IsUnique();

            modelBuilder.Entity<Course>(b =>
            {
                b.Property(c => c.CourseCode)
                .HasMaxLength(20)
                .IsRequired();
            });

            modelBuilder.Entity<Department>(b =>
            {
                b.HasIndex(d => d.DepartmentName)
                .IsUnique();

                b.Property(d => d.DepartmentName)
                .HasMaxLength(100).IsRequired();
            });

            modelBuilder.Entity<Course>()
                .HasIndex(c => new { c.DepartmentID, c.CourseCode })
                .IsUnique();

            modelBuilder.Entity<Semester>()
                .HasIndex(s => s.IsActive)
                .HasFilter("\"IsActive\" = TRUE")
                .IsUnique();

            modelBuilder.Entity<Semester>()
                .HasIndex(s => s.Name)
                .IsUnique();

            modelBuilder.Entity<Section>(b =>
            {
                b.HasIndex(s => new
                {
                    s.CourseID,
                    s.SemesterID,
                    s.SectionCode
                })
                 .IsUnique();

                b.Property(s => s.SectionCode)
                 .HasMaxLength(10)
                 .IsRequired();
            });

            modelBuilder.Entity<SectionStaff>()
                .HasIndex(ss => new { ss.SectionID, ss.PersonID })
                .IsUnique();

            modelBuilder.Entity<SectionStaff>()
                .Property(ss => ss.Role)
                .HasConversion<string>();

            modelBuilder.Entity<Enrollment>()
                .HasIndex(e => new
                {
                    e.StudentID,
                    e.SectionID,
                    e.AttemptNo
                })
                .IsUnique();

            modelBuilder.Entity<AssessmentResult>()
                .HasIndex(ar => new
                {
                    ar.AssessmentID,
                    ar.EnrollmentID
                })
                .IsUnique();

            modelBuilder.Entity<StudentSubmission>()
                .HasIndex(ss => new
                {
                    ss.AssignmentID,
                    ss.EnrollmentID
                })
                .IsUnique();

            modelBuilder.Entity<AnnouncementRead>()
                .HasIndex(r => new { r.AnnouncementID, r.StudentID })
                .IsUnique();

            modelBuilder.Entity<StaffAnnouncementRead>()
                .HasIndex(r => new { r.AnnouncementID, r.PersonID })
                .IsUnique();

            modelBuilder.Entity<StaffAnnouncementRead>()
                .HasIndex(r => r.PersonID);

            modelBuilder.Entity<AuditLog>(b =>
            {
                b.HasIndex(al => al.CreatedAt);

                b.HasIndex(al => new
                {
                    al.UserID,
                    al.CreatedAt
                });

                b.Property(al => al.Details)
                    .HasMaxLength(1000);

                b.Property(al => al.IPAddress)
                    .HasMaxLength(45);
            });

            // Precisions 

            modelBuilder.Entity<Student>()
                .Property(s => s.CurrentCGPA)
                .HasPrecision(3, 2);

            modelBuilder.Entity<University>(entity =>
            {
                entity.Property(u => u.MaxCreditsPerSemester)
                .HasPrecision(5, 2);

                entity.Property(u => u.MaxRetakes)
                .HasPrecision(3, 2);
            });

            modelBuilder.Entity<UniversityGpaPolicy>(entity =>
            {
                entity.Property(p => p.MinCGPA).HasPrecision(3, 2);
                entity.Property(p => p.MaxCGPA).HasPrecision(3, 2);
                entity.Property(p => p.MaxCreditsPerSemester).HasPrecision(5, 2);
            });

            modelBuilder.Entity<Course>()
            .Property(c => c.TAUCredits)
            .HasPrecision(3, 1);

            modelBuilder.Entity<Course>()
                .Property(c => c.ECTSCredits)
                .HasPrecision(3, 1);
            modelBuilder.Entity<GPARecord>()
                .Property(g => g.SemesterGPA)
                .HasPrecision(3, 2);

            modelBuilder.Entity<Assessment>()
                .Property(a => a.Weight)
                .HasPrecision(5, 2);

            /* (Max Points Modelde commentlenib (men elememisem))
            modelBuilder.Entity<Assessment>()
                .Property(a => a.MaxPoints)
                .HasPrecision(5, 2); 
            */
            modelBuilder.Entity<AssessmentResult>()
                .Property(ar => ar.Score)
                .HasPrecision(5, 2);

            // Enums

            modelBuilder.Entity<Person>()
                .Property(p => p.Gender)
                .HasConversion<string>();

            modelBuilder.Entity<SectionMeeting>()
                .Property(sm => sm.DayOfWeek)
                .HasConversion<string>();

            modelBuilder.Entity<Assessment>()
                .Property(a => a.Type)
                .HasConversion<string>();

            modelBuilder.Entity<Announcement>()
                .Property(a => a.AudienceScope)
                .HasConversion<string>();

            modelBuilder.Entity<Role>()
                .Property(r => r.RoleName)
                .HasConversion<string>();

            modelBuilder.Entity<Department>()
                .Property(d => d.GradeSystem)
                .HasConversion<string>();

            modelBuilder.Entity<Enrollment>()
                .Property(e => e.Status)
                .HasConversion<string>();

            modelBuilder.Entity<AuditLog>()
                .Property(al => al.EventType)
                .HasConversion<string>();

            // Timestamps
            modelBuilder.Entity<Enrollment>()
                .Property(s => s.EnrollDate)
                .HasDefaultValueSql("CURRENT_DATE");

            modelBuilder.Entity<Assignment>()
                .Property(a => a.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP");

            modelBuilder.Entity<AssignmentMaterial>()
                .Property(am => am.UploadedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP");

            modelBuilder.Entity<CourseMaterial>()
                .Property(cm => cm.UploadedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP");

            modelBuilder.Entity<StudentSubmission>()
                .Property(s => s.SubmittedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP");

            modelBuilder.Entity<Announcement>()
                .Property(a => a.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP");

            // Concurrency Tokens
            var concurrencyTokenEntities = new[]
            {
                typeof(Person), typeof(User), typeof(Student), typeof(Instructor),
                typeof(University), typeof(UniversityGpaPolicy), typeof(Department),
                typeof(Faculty), typeof(Course), typeof(Semester), typeof(Section),
                typeof(Enrollment), typeof(Assessment), typeof(AssessmentResult),
                typeof(Assignment), typeof(StudentSubmission), typeof(Announcement),
                typeof(SectionGrade)
            };

            foreach (var entityType in concurrencyTokenEntities)
            {
                modelBuilder.Entity(entityType)
                    .Property<uint>("xmin")
                    .HasColumnType("xid")
                    .ValueGeneratedOnAddOrUpdate()
                    .IsConcurrencyToken();
            }

        }
    }
}
