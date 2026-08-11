namespace TAUPortal.Models.Tables
{
    public class StudentSubmission
    {
        public int ID { get; set; }

        public int AssignmentID { get; set; }

        public int EnrollmentID { get; set; }

        public DateTime SubmittedAt { get; set; }

        public Assignment Assignment { get; set; } = null!;

        public Enrollment Enrollment { get; set; } = null!;

        public ICollection<SubmissionFile> SubmissionFiles { get; set; } = new List<SubmissionFile>();
    }
}
