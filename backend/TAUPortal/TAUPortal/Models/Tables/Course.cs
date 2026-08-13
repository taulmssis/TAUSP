namespace TAUPortal.Models.Tables
{
    public class Course
    {
        public int ID { get; set; }

        public required string CourseName { get; set; }

        public int DepartmentID { get; set; }

        public decimal TAUCredits { get; set; }

        public decimal ECTSCredits { get; set; }

        public Department Department { get; set; } = null!;
        public ICollection<CoursePre> Prerequisites { get; set; } = new List<CoursePre>();
        
        public ICollection<CoursePre> RequiredFor { get; set; } = new List<CoursePre>();
    }
}
