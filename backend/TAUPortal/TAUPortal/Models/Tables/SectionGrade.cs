using TAUPortal.Models.Common;
namespace TAUPortal.Models.Tables
{
    public class SectionGrade : IHasUpdatedAt
    {
        public int ID { get; set; }

        public int EnrollmentID { get; set; }

        public required string LetterGrade { get; set; }

        public DateTime RecordedAt { get; set; }
        
        public DateTime UpdatedAt { get; set; }

        public Enrollment Enrollment { get; set; } = null!;
    }
}
