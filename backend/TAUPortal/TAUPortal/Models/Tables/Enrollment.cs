using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
namespace TAUPortal.Models.Tables
{
    public class Enrollment : IHasUpdatedAt
    {
        public int ID { get; set; }

        public int StudentID { get; set; }

        public int SectionID { get; set; }

        public EnrollmentStatus Status { get; set; }

        public DateOnly EnrollDate { get; set; }
        
        public DateTime UpdatedAt { get; set; }

        public int AttemptNo { get; set; }

        public Student Student { get; set; } = null!;

        public Section Section { get; set; } = null!;

        public ICollection<AssessmentResult> AssessmentResults { get; set; } = new List<AssessmentResult>();

        public SectionGrade? SectionGrade { get; set; }

        public ICollection<StudentSubmission> Submissions { get; set; } = new List<StudentSubmission>(); 
    }
}
