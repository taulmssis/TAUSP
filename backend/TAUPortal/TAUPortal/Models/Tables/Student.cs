using System.ComponentModel.DataAnnotations;

namespace TAUPortal.Models.Tables
{
    public class Student
    {
        public int ID { get; set; }

        public int PersonID { get; set; }

        public Person Person { get; set; } = null!;

        public required string StudentNumber { get; set; }

        public DateOnly AdmissionDate { get; set; }

        public int DepartmentID { get; set; }

        [Range(typeof(decimal), "0.00", "4.00")]
        public decimal? CurrentCGPA { get; set; }

        [Range(1, 4)]
        public int YearOfStudy { get; set; }

        public bool IsGraduated { get; set; }

        public Department Department { get; set; } = null!;

        public ICollection<GPARecord> GPARecords { get; set; } = new List<GPARecord>();

        public ICollection<Enrollment> Enrollments { get; set; } = new List<Enrollment>();
    }
}