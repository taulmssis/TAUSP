namespace TAUPortal.Models.Tables
{
    public class AssessmentResult
    {
        public int ID { get; set; }

        public int AssessmentID { get; set; }

        public int EnrollmentID { get; set; }

        public decimal Score { get; set; }

        public Assessment Assessment { get; set; } = null!;

        public Enrollment Enrollment { get; set; } = null!;
    }
}
