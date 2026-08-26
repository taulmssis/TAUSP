using TAUPortal.Models.Enums;
namespace TAUPortal.Models.Tables
{
    public class Department
    {
        public int ID { get; set; }

        public required string DepartmentName { get; set; }

        public required string BelongedUni {  get; set; }

        public int UniversityID { get; set; }

        public int? DepartmentHeadID { get; set; }

        public int FacultyID { get; set; }

        public GradeSystem GradeSystem { get; set; }

        public Instructor? DepartmentHead { get; set; }

        public Faculty Faculty { get; set; } = null!;

        public University University { get; set; } = null!;

        public ICollection<Course> Courses { get; set; } = new List<Course>();

        public ICollection<Student> Students { get; set; } = new List<Student>();

        public ICollection<Instructor> Instructors { get; set; } = new List<Instructor>();
        
        public ICollection<Announcement> Announcements { get; set; } = new List<Announcement>();
    }
}
