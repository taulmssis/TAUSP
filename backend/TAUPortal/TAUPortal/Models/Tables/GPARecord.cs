using System.ComponentModel.DataAnnotations;

namespace TAUPortal.Models.Tables
{
    public class GPARecord
    {
        public int Id { get; set; }
        public int StudentID { get; set; }

        public int SemesterID { get; set; }

        [Range(typeof(decimal), "0.00", "4.00")]
        public decimal SemesterGPA { get; set; }

        public Student Student { get; set; } = null!;

        public Semester Semester { get; set; } = null!;
    }
}
