namespace TAUPortal.Models.Tables
{
    public class Section
    {
        public int ID { get; set; }

        public int CourseID { get; set; }

        public int SemesterID { get; set; }

        public required string SectionCode { get; set; }

        public int Capacity { get; set; }

        public DateTime? RegistrationOpenDate { get; set; }

        public DateTime? RegistrationCloseDate { get; set; }

        public Course Course { get; set; } = null!;

        public Semester Semester { get; set; } = null!;

        public ICollection<SectionMeeting> Meetings { get; set; } = new List<SectionMeeting>();

        public ICollection<Enrollment> Enrollments { get; set; } = new List<Enrollment>();

        public ICollection<Assessment> Assessments { get; set; } = new List<Assessment>();

        public ICollection<CourseMaterial> CourseMaterials { get; set; } = new List<CourseMaterial>();

        public ICollection<Announcement> Announcements { get; set; } = new List<Announcement>();

        public ICollection<SectionStaff> Staff { get; set; } = new List<SectionStaff>();
    }
}
