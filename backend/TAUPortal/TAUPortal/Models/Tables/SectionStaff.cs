using TAUPortal.Models.Enums;
namespace TAUPortal.Models.Tables
{
    public class SectionStaff
    {
        public int ID { get; set; }

        public int SectionID { get; set; }

        public int PersonID { get; set; }
        
        public SectionRole Role { get; set; }

        public Section Section { get; set; } = null!;

        public Person Person { get; set; } = null!;
    }
}
