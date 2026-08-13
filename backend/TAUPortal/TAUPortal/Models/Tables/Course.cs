namespace TAUPortal.Models.Tables
{
    public class Course
    {
        public int ID { get; set; }

        public required string CourseName { get; set; }

        public required string CourseCode { get; set; }

        public int DepartmentID { get; set; }

        public decimal TAUCredits { get; set; }

        public decimal ECTSCredits { get; set; }

        public Department Department { get; set; } = null!;

        public ICollection<Section> Sections { get; set; } = new List<Section>();
        
        public ICollection<CoursePre> Prerequisites { get; set; } = new List<CoursePre>();
        
        public ICollection<CoursePre> RequiredFor { get; set; } = new List<CoursePre>();
    }
}
