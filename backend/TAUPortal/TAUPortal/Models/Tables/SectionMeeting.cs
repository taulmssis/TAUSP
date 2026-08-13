using System;

namespace TAUPortal.Models.Tables
{
    public class SectionMeeting
    {
        public int ID { get; set; }

        public int SectionID { get; set; }

        public DayOfWeek DayOfWeek { get; set; }

        public TimeOnly StartTime { get; set; }

        public TimeOnly EndTime { get; set; }

        public Section Section { get; set; } = null!;
    }
}
