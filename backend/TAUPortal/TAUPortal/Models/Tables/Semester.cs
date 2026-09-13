namespace TAUPortal.Models.Tables
{
    public class Semester
    {
        public int ID { get; set; }

        public required string Name { get; set; }

        public DateOnly StartDate { get; set; }

        public DateOnly EndDate { get; set; }

        public bool IsActive { get; set; }

        public DateTime? RegistrationOpenDate { get; set; }

        public DateTime? RegistrationCloseDate { get; set; }

        public ICollection<Section> Sections { get; set; } = new List<Section>();

        public ICollection<GPARecord> GPARecords { get; set; } = new List<GPARecord>();
    }
}