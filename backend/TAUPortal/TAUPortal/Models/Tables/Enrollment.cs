using TAUPortal.Models.Enums;
namespace TAUPortal.Models.Tables
{
    public class Enrollment
    {
        public int ID { get; set; }

        public int StudentID { get; set; }

        public int SectionID { get; set; }

        public EnrollmentStatus Status { get; set; }

        public DateOnly EnrollDate { get; set; }

        public int AttemptNo { get; set; }

        public Student Student { get; set; } = null!;

        public Section Section { get; set; } = null!;

        public ICollection<AssessmentResult> AssessmentResults { get; set; } = new List<AssessmentResult>();

        public SectionGrade? SectionGrade { get; set; } = null!;

        public ICollection<StudentSubmission> Submissions { get; set; } = new List<StudentSubmission>(); 
    }
}
