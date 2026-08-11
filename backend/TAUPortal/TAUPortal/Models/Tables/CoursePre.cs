namespace TAUPortal.Models.Tables
{
    public class CoursePre
    {
        public int PreCourseID { get; set; }

        public int CourseID { get; set; }

        public Course Course { get; set; } = null!;

        public Course PreCourse { get; set; } = null!;

    }
}
