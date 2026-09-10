using TAUPortal.Models.Common;
namespace TAUPortal.Models.Tables
{
    public class User : IAuditable
    {
        public int ID {  get; set; }

        public int PersonID { get; set; }

        public Person Person { get; set; } = null!;

        public int RoleID { get; set; }

        public required string Username { get; set; }

        public required string PasswordHash { get; set; }

        public required string UniversityEmail { get; set; }

        public bool IsActive { get; set; }

        public DateTime CreatedAt { get; set; }

        public DateTime UpdatedAt { get; set; }

        public int FailedLoginAttempts { get; set; }

        public DateTime? FirstFailedLoginAt { get; set; }

        public DateTime? LockedUntil { get; set; }

        public int TokenVersion { get; set; }

        public Role Role { get; set; } = null!;

        public ICollection<Announcement> Announcements { get; set; } = new List<Announcement>();

        public ICollection<AuditLog> AuditLogs { get; set; } = new List<AuditLog>();
    }
}
