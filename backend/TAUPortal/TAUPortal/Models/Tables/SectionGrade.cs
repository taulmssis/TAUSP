namespace TAUPortal.Models.Tables
{
    public class SectionGrade
    {
        public int ID { get; set; }

        public int EnrollmentID { get; set; }

        public required string LetterGrade { get; set; }

        public DateTime RecordedAt { get; set; }

        public Enrollment Enrollment { get; set; } = null!;
    }
}
