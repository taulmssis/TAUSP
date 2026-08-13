namespace TAUPortal.Models.Tables
{
    public class GPARecord
    {
        public int Id { get; set; }
        public int StudentID { get; set; }

        public int SemesterID { get; set; }

        public decimal SemesterGPA { get; set; }

        public Student Student { get; set; } = null!;
        public Semester Semester { get; set; } = null!;
    }
}
