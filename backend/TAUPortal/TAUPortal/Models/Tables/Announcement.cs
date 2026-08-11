using TAUPortal.Models.Enums;
namespace TAUPortal.Models.Tables
{
    public class Announcement
    {
        public int ID { get; set; }

        public int UserID { get; set; }

        public AnnouncementScope AudienceScope { get; set; }

        public int? SectionID { get; set; }

        public int? DepartmentID { get; set; }

        public DateTime CreatedAt { get; set; }

        public required string Title { get; set; }

        public required string Content { get; set; }

        public User User { get; set; } = null!;

        public Section? Section { get; set; }

        public Department? Department { get; set; }
    }
}
