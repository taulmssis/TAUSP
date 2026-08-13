using System.ComponentModel.DataAnnotations;

namespace TAUPortal.Models.Tables
{
    public class Student
    {
        public int ID { get; set; }

        public int UserID {  get; set; }

        public DateOnly AdmissionDate { get; set; }

        public int DepartmentID { get; set; }   

        public string? Residency {  get; set; }

        [Range(typeof(decimal), "0.00", "4.00")]
        public decimal? CurrentCGPA { get; set; }

        public User User { get; set; } = null!;

        public Department Department { get; set; } = null!;

        public ICollection<GPARecord> GPARecords { get; set; } = new List<GPARecord>();

        public ICollection<Enrollment> Enrollments { get; set; } = new List<Enrollment>();
    }
}
