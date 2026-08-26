namespace TAUPortal.Models.Tables
{ 

    // A CGPA-banded override of University's defaults, e.g.
    public class UniversityGpaPolicy
    {
        public int ID { get; set; }

        public int UniversityID { get; set; }

        public decimal MinCGPA { get; set; }

        public decimal MaxCGPA { get; set; }

        public decimal MaxCreditsPerSemester { get; set; }

        public int MaxRetakesPerSemester { get; set; }

        public University University { get; set; } = null!;
    }
}