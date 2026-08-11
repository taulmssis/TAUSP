using TAUPortal.Models.Enums;
namespace TAUPortal.Models.Tables
{
    public class Assessment
    {
        public int ID { get; set; }

        public int SectionID { get; set; }

        public AssessmentType Type{ get; set; }

        public required string Title { get; set; }

        public decimal Weight { get; set; }

        public decimal MaxPoints { get; set; }

        public DateTime ScheduledStart { get; set; }

        public DateTime ScheduledEnd { get; set; }

        public Section Section { get; set; } = null!;

        public Assignment? Assignment { get; set; } 
    }
}
