using TAUPortal.Models.Enums;

namespace TAUPortal.Models.Tables
{
    public class AuditLog
    {
        public long ID { get; set; }

        public int? UserID { get; set; }

        public AuditEventType EventType { get; set; }

        public DateTime CreatedAt { get; set; }

        public string? Details { get; set; }

        public string? IPAddress { get; set; }

        public User? User { get; set; }
    }
}