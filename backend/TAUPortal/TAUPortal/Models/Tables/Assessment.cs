using System.ComponentModel.DataAnnotations;
using TAUPortal.Models.Enums;
namespace TAUPortal.Models.Tables
{
    public class Assessment
    {
        public int ID { get; set; }

        public int SectionID { get; set; }

        public AssessmentType Type{ get; set; }

        public required string Title { get; set; }

        [Range(0,1)]
        public decimal Weight { get; set; }

       /* [Range(0,200)]
        public decimal MaxPoints { get; set; }*/

        public DateTime ScheduledStart { get; set; }

        public DateTime ScheduledEnd { get; set; }

        public Section Section { get; set; } = null!;

        public Assignment? Assignment { get; set; }

        public ICollection<AssessmentResult> AssessmentResults { get; set; } = new List<AssessmentResult>();
        
    }
}
